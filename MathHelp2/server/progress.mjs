// Tiến độ học: hợp nhất thao tác từ nhiều tab và thiết bị, phát hiện xung đột bằng version.
import { createHash } from 'node:crypto';
import { transaction } from './db.mjs';
import { ApiError, badRequest } from './errors.mjs';
import * as v from './validate.mjs';

export function emptyState() {
  return {
    currentChapter: 1, currentStep: 0, started: false, positionAt: 0,
    theme: 'light', reduceMotion: false, prefsAt: 0,
    completed: {}, revs: {}, legacySolved: {}, lastReset: ''
  };
}

export function createProgress(db, now) {
  const read = db.prepare('SELECT state, version, epoch FROM progress WHERE user_id = ?');
  const write = db.prepare('UPDATE progress SET state = ?, version = ?, epoch = ?, updated_at = ? WHERE user_id = ?');

  function load(userId) {
    const row = read.get(userId);
    return { state: JSON.parse(row.state), version: row.version, epoch: row.epoch };
  }
  function save(userId, rec) { write.run(JSON.stringify(rec.state), rec.version, rec.epoch, now(), userId); }

  /** Dữ liệu gửi cho trình duyệt, bỏ phần quản lý nội bộ. */
  function view(rec) {
    const { currentChapter, currentStep, started, theme, reduceMotion, completed, legacySolved } = rec.state;
    return { version: rec.version, epoch: rec.epoch, state: { currentChapter, currentStep, started, theme, reduceMotion, completed, legacySolved } };
  }

  function parseOp(raw) {
    v.object(raw, 'Thao tác');
    const op = {
      type: v.oneOf(raw.type, 'Loại thao tác', ['position', 'complete', 'prefs', 'reset']),
      base: v.integer(raw.base, 'Phiên bản gốc', 1, Number.MAX_SAFE_INTEGER),
      epoch: v.integer(raw.epoch, 'Đợt tiến độ', 1, Number.MAX_SAFE_INTEGER),
      client: v.requestId(raw.client),
      age: v.integer(raw.age, 'Thời điểm thao tác', 0, 366 * 86400_000)
    };
    if (op.type === 'position' || op.type === 'complete') op.chapter = v.integer(raw.chapter, 'Mã chương', 1, 13);
    if (op.type === 'position') op.step = v.integer(raw.step, 'Bước học', 0, 5);
    if (op.type === 'complete') op.value = v.boolean(raw.value, 'Trạng thái hoàn thành');
    if (op.type === 'prefs') {
      op.theme = v.oneOf(raw.theme, 'Giao diện', ['light', 'dark']);
      op.reduceMotion = v.boolean(raw.reduceMotion, 'Giảm chuyển động');
    }
    if (op.type === 'reset') op.id = v.requestId(raw.id);
    return op;
  }

  /**
   * Quy tắc hợp nhất:
   * - Hoàn thành/bỏ hoàn thành: áp dụng nếu chương đó chưa bị nơi khác đổi kể từ phiên bản mà tab này biết.
   *   Nếu đã bị đổi thành giá trị trái ngược thì không ghi, trả về `conflicts` để người học chọn.
   * - Vị trí học và tùy chọn hiển thị: thao tác diễn ra sau cùng được giữ.
   * - Đặt lại: chỉ khi tab đang có phiên bản mới nhất; sau đó thao tác thuộc đợt cũ bị từ chối.
   */
  function apply(userId, body) {
    v.object(body);
    const ops = v.array(body.ops, 'Danh sách thao tác', 60).map(parseOp).sort((a, b) => b.age - a.age);
    if (!ops.length) throw badRequest('Không có thao tác nào để lưu.');
    return transaction(db, () => {
      const rec = load(userId);
      const s = rec.state;
      const startVersion = rec.version;
      const next = rec.version + 1;
      const conflicts = [];
      const revsBefore = { ...s.revs };
      let changed = false;
      for (const op of ops) {
        if (op.type === 'reset' && s.lastReset === op.id) continue; // gửi lại cùng yêu cầu
        if (op.epoch !== rec.epoch) {
          if (op.type !== 'prefs') {
            throw new ApiError(409, 'PROGRESS_WAS_RESET', 'Tiến độ đã được đặt lại ở tab hoặc thiết bị khác. Thay đổi cũ chưa được áp dụng.', { progress: view(rec) });
          }
        }
        const at = now() - op.age;
        if (op.type === 'complete') {
          const current = Boolean(s.completed[op.chapter]);
          if (current === op.value) continue;
          const rev = revsBefore[op.chapter];
          if (rev && rev.v > op.base && rev.by !== op.client) {
            conflicts.push({ chapter: op.chapter, yours: op.value, server: current });
            continue;
          }
          if (op.value) s.completed[op.chapter] = true; else delete s.completed[op.chapter];
          s.revs[op.chapter] = { v: next, by: op.client };
          changed = true;
        } else if (op.type === 'position') {
          if (at < s.positionAt) continue;
          s.positionAt = at;
          if (s.currentChapter !== op.chapter || s.currentStep !== op.step || !s.started) {
            s.currentChapter = op.chapter; s.currentStep = op.step; s.started = true;
            changed = true;
          }
        } else if (op.type === 'prefs') {
          if (at < s.prefsAt) continue;
          s.prefsAt = at;
          if (s.theme !== op.theme || s.reduceMotion !== op.reduceMotion) {
            s.theme = op.theme; s.reduceMotion = op.reduceMotion;
            changed = true;
          }
        } else {
          if (op.base !== startVersion) {
            throw new ApiError(409, 'RESET_CONFLICT', 'Tiến độ vừa thay đổi ở nơi khác. Hãy xem lại rồi xác nhận đặt lại.', { progress: view(rec) });
          }
          s.completed = {}; s.revs = {};
          s.currentChapter = 1; s.currentStep = 0; s.started = false; s.positionAt = now();
          s.lastReset = op.id;
          rec.epoch++;
          changed = true;
        }
      }
      if (changed) rec.version = next;
      save(userId, rec);
      return { ...view(rec), conflicts };
    });
  }

  function parseGuest(body) {
    v.object(body);
    const completed = [...new Set(v.array(body.completed, 'Chương đã xong', 13).map((c) => v.integer(c, 'Mã chương', 1, 13)))].sort((a, b) => a - b);
    const solved = [...new Set(v.array(body.solved, 'Câu đã giải', 60).map((q) => {
      if (typeof q !== 'string' || !/^(c\d{1,2}q\d|ex\d{1,2})$/.test(q)) throw badRequest('Mã câu hỏi không hợp lệ.');
      return q;
    }))].sort();
    let position = null;
    if (body.position) {
      v.object(body.position, 'Vị trí học');
      position = { chapter: v.integer(body.position.chapter, 'Mã chương', 1, 13), step: v.integer(body.position.step, 'Bước học', 0, 5) };
    }
    const fingerprint = createHash('sha256').update(JSON.stringify([completed, solved, position])).digest('hex');
    return { completed, solved, position, fingerprint };
  }

  /** Xem trước ('preview'), nhập ('import') hoặc từ chối ('decline') tiến độ khách. Nhập lại không cộng dồn. */
  function importGuest(userId, body) {
    const action = v.oneOf(body && body.action, 'Hành động', ['preview', 'import', 'decline']);
    const guest = parseGuest(body);
    const knownQuestions = new Set(db.prepare('SELECT DISTINCT question_id FROM question_versions').all().map((r) => r.question_id));
    guest.solved = guest.solved.filter((q) => knownQuestions.has(q));
    return transaction(db, () => {
      const rec = load(userId);
      const s = rec.state;
      const verified = new Set(db.prepare('SELECT DISTINCT question_id FROM attempts WHERE user_id = ? AND correct = 1').all(userId).map((r) => r.question_id));
      const before = db.prepare('SELECT decision FROM guest_imports WHERE user_id = ? AND fingerprint = ?').get(userId, guest.fingerprint);
      const newChapters = guest.completed.filter((c) => !s.completed[c]);
      const newSolved = guest.solved.filter((q) => !s.legacySolved[q] && !verified.has(q));
      const usePosition = Boolean(guest.position) && !s.started;
      const summary = {
        decision: before ? before.decision : null,
        newChapters, newSolved, position: usePosition ? guest.position : null,
        duplicateChapters: guest.completed.length - newChapters.length,
        duplicateSolved: guest.solved.length - newSolved.length
      };
      if (action === 'preview') return summary;
      db.prepare(`INSERT INTO guest_imports (user_id, fingerprint, decision, at) VALUES (?, ?, ?, ?)
        ON CONFLICT (user_id, fingerprint) DO UPDATE SET decision = excluded.decision, at = excluded.at`)
        .run(userId, guest.fingerprint, action === 'import' ? 'imported' : 'declined', now());
      if (action === 'import' && (newChapters.length || newSolved.length || usePosition)) {
        rec.version++;
        for (const c of newChapters) { s.completed[c] = true; s.revs[c] = { v: rec.version, by: 'import' }; }
        for (const q of newSolved) s.legacySolved[q] = true;
        if (usePosition) { s.currentChapter = guest.position.chapter; s.currentStep = guest.position.step; s.started = true; s.positionAt = now(); }
        save(userId, rec);
      }
      return { ...summary, progress: view(rec) };
    });
  }

  return {
    init(userId) { db.prepare('INSERT INTO progress (user_id, state, version, epoch, updated_at) VALUES (?, ?, 1, 1, ?)').run(userId, JSON.stringify(emptyState()), now()); },
    get: (userId) => view(load(userId)),
    load, apply, importGuest,
    /** Gọi bên trong giao dịch của thao tác xóa lịch sử. */
    clearSolvedMarks(userId) {
      const rec = load(userId);
      if (!Object.keys(rec.state.legacySolved).length) return;
      rec.state.legacySolved = {};
      rec.version++;
      save(userId, rec);
    }
  };
}
