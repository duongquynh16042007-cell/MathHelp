// Quản trị học liệu: nháp → chờ duyệt → đã duyệt → xuất bản. Phiên bản đã xuất bản không sửa được.
import { createHash } from 'node:crypto';
import { expandQuestion, questionBody } from './content.mjs';
import { transaction } from './db.mjs';
import { ApiError, badRequest, notFound } from './errors.mjs';
import * as v from './validate.mjs';

const OPEN = ['draft', 'review', 'approved'];
const TRANSITIONS = {
  submit: { from: ['draft'], to: 'review' },
  approve: { from: ['review'], to: 'approved' },
  reject: { from: ['review', 'approved'], to: 'draft' },
  publish: { from: ['approved'], to: 'published' },
  archive: { from: OPEN, to: 'archived' }
};

export function createAdmin(db, { now }) {
  const all = db.prepare('SELECT * FROM question_versions WHERE question_id = ? ORDER BY version DESC');
  const one = db.prepare('SELECT * FROM question_versions WHERE question_id = ? AND version = ?');
  const log = (actor, action, id, version) =>
    db.prepare('INSERT INTO content_audit (actor_id, action, question_id, version, at) VALUES (?, ?, ?, ?, ?)').run(actor, action, id, version, now());
  const view = (row) => ({ ...expandQuestion(row), wasPublished: Boolean(row.was_published), updatedAt: row.updated_at, publishedAt: row.published_at });
  function need(id, version) {
    const row = one.get(id, version);
    if (!row) throw notFound('Không tìm thấy phiên bản câu hỏi này.');
    return row;
  }
  const stale = () => new ApiError(409, 'VERSION_CHANGED', 'Phiên bản này vừa được thay đổi ở nơi khác. Hãy tải lại rồi thử tiếp.');

  return {
    list() {
      const rows = db.prepare('SELECT * FROM question_versions ORDER BY version').all();
      const map = new Map();
      for (const r of rows) {
        const q = map.get(r.question_id) || { id: r.question_id, kind: r.kind, chapter: r.chapter, position: r.position, q: '', published: null, open: null, versions: 0 };
        q.versions++;
        if (r.status === 'published') { q.published = r.version; q.q = JSON.parse(r.body).q; }
        if (OPEN.includes(r.status)) q.open = { version: r.version, status: r.status };
        map.set(r.question_id, q);
      }
      return [...map.values()].sort((a, b) => (a.kind === b.kind ? (a.kind === 'exam' ? 0 : a.chapter - b.chapter) || a.position - b.position : a.kind === 'chapter' ? -1 : 1));
    },
    versions(id) {
      const rows = all.all(id);
      if (!rows.length) throw notFound('Không tìm thấy câu hỏi này.');
      return rows.map(view);
    },
    createDraft(actor, id, body) {
      const from = v.integer(v.object(body).fromVersion, 'Phiên bản nguồn', 1, 1e6);
      return transaction(db, () => {
        const rows = all.all(id);
        const source = rows.find((r) => r.version === from);
        if (!source) throw notFound('Không tìm thấy phiên bản nguồn.');
        if (rows.some((r) => OPEN.includes(r.status))) throw new ApiError(409, 'DRAFT_EXISTS', 'Câu này đang có một bản chưa xuất bản. Hãy hoàn tất hoặc lưu trữ bản đó trước.');
        const version = rows[0].version + 1;
        db.prepare(`INSERT INTO question_versions (question_id, version, kind, chapter, position, status, body, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, ?)`).run(id, version, source.kind, source.chapter, source.position, source.body, now(), now());
        log(actor, 'draft', id, version);
        return view(one.get(id, version));
      });
    },
    update(actor, id, version, body) {
      v.object(body);
      const q = v.string(body.q, 'Nội dung câu hỏi', { min: 1, max: 1000 }).trim();
      const exp = v.string(body.exp, 'Lời giải', { min: 1, max: 2000 }).trim();
      const src = v.string(body.src ?? '', 'Nguồn', { max: 200 }).trim();
      const texts = v.array(body.options, 'Phương án', 6).map((o) => v.string(o, 'Phương án', { min: 1, max: 500 }).trim());
      if (texts.length < 2) throw badRequest('Cần ít nhất 2 phương án.');
      if (new Set(texts).size !== texts.length || texts.includes('')) throw badRequest('Các phương án phải khác nhau và không để trống.');
      if (!q || !exp) throw badRequest('Câu hỏi và lời giải không được để trống.');
      const correct = v.integer(body.correct, 'Phương án đúng', 0, texts.length - 1);
      // Mã phương án suy ra từ nội dung và sắp theo mã, nên thứ tự hiển thị không tiết lộ đáp án.
      const code = (t) => createHash('sha256').update(id + '|' + t).digest('hex').slice(0, 6);
      const opts = texts.map((t) => ({ id: code(t), t })).sort((a, b) => (a.id < b.id ? -1 : 1));
      if (new Set(opts.map((o) => o.id)).size !== opts.length) throw badRequest('Hai phương án bị trùng mã, hãy sửa nhẹ một phương án.');
      return transaction(db, () => {
        const row = need(id, version);
        if (row.status !== 'draft') throw new ApiError(409, 'NOT_EDITABLE', 'Chỉ sửa được bản nháp.');
        if (row.updated_at !== body.updatedAt) throw stale();
        db.prepare('UPDATE question_versions SET body = ?, updated_at = ? WHERE question_id = ? AND version = ?')
          .run(questionBody({ q, opts, answer: code(texts[correct]), exp, src }), Math.max(now(), row.updated_at + 1), id, version);
        log(actor, 'edit', id, version);
        return view(one.get(id, version));
      });
    },
    transition(actor, id, version, body) {
      const action = v.oneOf(v.object(body).action, 'Thao tác', Object.keys(TRANSITIONS));
      const t = TRANSITIONS[action];
      return transaction(db, () => {
        const row = need(id, version);
        if (row.updated_at !== body.updatedAt) throw stale();
        if (!t.from.includes(row.status)) throw new ApiError(409, 'BAD_TRANSITION', 'Trạng thái hiện tại không cho phép thao tác này.');
        const at = Math.max(now(), row.updated_at + 1);
        if (action === 'publish') {
          db.prepare(`UPDATE question_versions SET status = 'archived', updated_at = ? WHERE question_id = ? AND status = 'published'`).run(at, id);
          db.prepare(`UPDATE question_versions SET status = 'published', was_published = 1, published_at = ?, updated_at = ? WHERE question_id = ? AND version = ?`).run(at, at, id, version);
        } else {
          db.prepare('UPDATE question_versions SET status = ?, updated_at = ? WHERE question_id = ? AND version = ?').run(t.to, at, id, version);
        }
        log(actor, action, id, version);
        return view(one.get(id, version));
      });
    },
    audit: () => db.prepare(`SELECT a.id, a.action, a.question_id AS questionId, a.version, a.at, u.username AS actor
      FROM content_audit a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.id DESC LIMIT 100`).all()
  };
}
