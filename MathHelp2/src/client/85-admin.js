  // ---- QUẢN TRỊ HỌC LIỆU (quyền được kiểm tra ở API) ----
  const STATUS_LABEL = { draft: 'Bản nháp', review: 'Chờ duyệt', approved: 'Đã duyệt', published: 'Đang dùng', archived: 'Lưu trữ' };
  const STATUS_PILL = { draft: 'pill-amber', review: 'pill-violet', approved: 'pill-blue', published: 'pill-mint', archived: '' };
  const ACTION_LABEL = { draft: 'Tạo bản nháp', edit: 'Sửa bản nháp', submit: 'Gửi duyệt', approve: 'Duyệt', reject: 'Trả về nháp', publish: 'Xuất bản', archive: 'Lưu trữ' };
  const statusPill = (s) => '<span class="pill ' + STATUS_PILL[s] + '">' + STATUS_LABEL[s] + '</span>';

  async function loadInto(mount, load, draw) {
    mount.innerHTML = '<div class="card" role="status">Đang tải…</div>';
    try {
      const data = await load();
      if (mount.isConnected) draw(data);
    } catch (e) {
      if (!mount.isConnected) return;
      mount.innerHTML = callout('rose', esc(e.message)) + '<button type="button" class="btn btn-primary btn-sm" style="margin-top:0.6rem;">Thử lại</button>';
      mount.querySelector('button').addEventListener('click', () => loadInto(mount, load, draw));
    }
  }

  function renderAdmin() {
    mainRoot.innerHTML =
      '<h1 style="font-size:1.55rem;">Quản trị học liệu</h1>' +
      '<p style="color:var(--ink-2); font-size:0.9rem;">Mỗi thay đổi tạo một phiên bản mới: nháp → chờ duyệt → đã duyệt → đang dùng. Phiên bản từng xuất bản không sửa được, nên kết quả cũ của học viên giữ nguyên.</p>' +
      '<div style="display:flex; gap:0.45rem; margin-bottom:0.9rem;"><button type="button" class="btn btn-primary btn-sm" id="adm-list">36 câu hỏi</button><button type="button" class="btn btn-soft btn-sm" id="adm-audit">Nhật ký thay đổi</button></div>' +
      '<div id="admin-mount"></div>';
    const mount = document.getElementById('admin-mount');
    const tabs = [document.getElementById('adm-list'), document.getElementById('adm-audit')];
    const select = (i) => tabs.forEach((t, k) => { t.className = 'btn ' + (k === i ? 'btn-primary' : 'btn-soft') + ' btn-sm'; });
    tabs[0].addEventListener('click', () => confirmLeaveEdit(() => { select(0); adminList(mount); }));
    tabs[1].addEventListener('click', () => confirmLeaveEdit(() => { select(1); adminAudit(mount); }));
    adminList(mount);
  }
  function adminList(mount) {
    loadInto(mount, () => api('GET', 'admin/questions'), ({ questions }) => {
      mount.innerHTML = '<div class="card" style="display:grid; gap:0.5rem;">' + questions.map((q) =>
        '<div class="result-row"><div><span class="pill pill-blue">' + questionLabel(q) + '</span> <span class="pill">v' + q.published + '</span> ' + (q.open ? statusPill(q.open.status) : '') +
        '<div style="font-size:0.88rem; margin-top:0.25rem;">' + esc(q.q) + '</div></div>' +
        '<div class="result-actions"><button type="button" class="btn btn-soft btn-sm" data-q="' + q.id + '" aria-label="Quản lý ' + questionLabel(q) + '">Quản lý</button></div></div>').join('') + '</div>';
      mount.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => adminQuestion(mount, b.dataset.q)));
    });
  }
  function adminAudit(mount) {
    loadInto(mount, () => api('GET', 'admin/audit'), ({ entries }) => {
      mount.innerHTML = '<div class="card" style="overflow-x:auto;">' + (entries.length
        ? '<table class="fallback-table"><thead><tr><th>Thời điểm</th><th>Người thực hiện</th><th>Thao tác</th><th>Câu</th></tr></thead><tbody>' +
          entries.map((e) => '<tr><td>' + esc(formatTime(e.at)) + '</td><td>' + esc(e.actor || '—') + '</td><td>' + ACTION_LABEL[e.action] + '</td><td>' + esc(e.questionId) + ' v' + e.version + '</td></tr>').join('') + '</tbody></table>'
        : 'Chưa có thay đổi nào.') + '</div>';
    });
  }

  function previewHTML(v) {
    return '<p style="font-weight:700; margin-bottom:0.4rem;">' + esc(v.q) + '</p><div class="q-opts">' +
      v.opts.map((o) => '<div class="q-opt" style="cursor:default;' + (o.id === v.answer ? ' border-color:var(--mint);' : '') + '"><span>' + esc(o.t) + (o.id === v.answer ? ' <strong>(đáp án)</strong>' : '') + '</span></div>').join('') +
      '</div>' + callout('mint', '<strong>Lời giải:</strong> ' + esc(v.exp)) + (v.src ? '<p style="font-size:0.78rem; color:var(--ink-3); margin:0.4rem 0 0;">' + esc(v.src) + '</p>' : '');
  }

  function adminQuestion(mount, id, message) {
    unsavedEdit = false;
    loadInto(mount, () => api('GET', 'admin/questions/' + id), ({ versions }) => {
      const open = versions.find((v) => ['draft', 'review', 'approved'].includes(v.status));
      const act = (action, label, cls) => '<button type="button" class="btn ' + (cls || 'btn-soft') + ' btn-sm" data-act="' + action + '">' + label + '</button>';
      const buttons = !open ? '' : {
        draft: act('submit', 'Gửi duyệt', 'btn-primary') + act('archive', 'Bỏ bản nháp'),
        review: act('approve', 'Duyệt', 'btn-primary') + act('reject', 'Trả về nháp') + act('archive', 'Lưu trữ'),
        approved: act('publish', 'Xuất bản', 'btn-solid') + act('reject', 'Trả về nháp') + act('archive', 'Lưu trữ')
      }[open.status];
      mount.innerHTML =
        '<button type="button" class="btn btn-soft btn-sm" id="adm-back" style="margin-bottom:0.7rem;">← Danh sách câu hỏi</button>' +
        '<h2 style="font-size:1.15rem;">' + questionLabel(versions[0]) + '</h2>' +
        '<div id="adm-msg" role="status" style="margin-bottom:0.7rem;">' + (message ? callout('mint', esc(message)) : '') + '</div>' +
        (open ? '<div class="card" style="margin-bottom:0.9rem;"><div style="margin-bottom:0.6rem;">' + statusPill(open.status) + ' <span class="pill">v' + open.version + '</span></div>' +
          (open.status === 'draft' ? editorHTML(open) : '') +
          '<h3 style="font-size:0.95rem; margin-top:0.8rem;">Xem trước như học viên thấy</h3><div id="adm-preview">' + previewHTML(open) + '</div>' +
          '<div class="dialog-actions" style="margin-top:0.8rem;">' + buttons + '</div></div>' : '') +
        '<div class="card"><h3 style="font-size:1rem;">Các phiên bản</h3>' + versions.filter((v) => v !== open).map((v) =>
          '<details style="border-top:1px solid var(--border); padding:0.6rem 0;"' + (v.status === 'published' ? ' open' : '') + '><summary style="cursor:pointer;">Phiên bản ' + v.version + ' ' + statusPill(v.status) +
          (v.publishedAt ? ' <span style="font-size:0.78rem; color:var(--ink-3);">xuất bản ' + esc(formatTime(v.publishedAt)) + '</span>' : '') + '</summary><div style="margin-top:0.6rem;">' + previewHTML(v) +
          (open ? '' : '<button type="button" class="btn btn-soft btn-sm" style="margin-top:0.6rem;" data-from="' + v.version + '">Tạo bản nháp từ phiên bản này</button>') + '</div></details>').join('') + '</div>';

      const msg = document.getElementById('adm-msg');
      const run = async (btn, label, fn, done) => {
        try { await withBusy(btn, label, fn); } catch (e) { msg.innerHTML = callout('rose', esc(e.message)); msg.scrollIntoView({ block: 'center' }); return; }
        if (mount.isConnected) adminQuestion(mount, id, done);
      };
      document.getElementById('adm-back').addEventListener('click', () => confirmLeaveEdit(() => adminList(mount)));
      mount.querySelectorAll('[data-from]').forEach((b) => b.addEventListener('click', () =>
        run(b, 'Đang tạo…', () => api('POST', 'admin/questions/' + id + '/drafts', { fromVersion: Number(b.dataset.from) }), 'Đã tạo bản nháp.')));
      mount.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', async () => {
        if (unsavedEdit && b.dataset.act !== 'archive') { msg.innerHTML = callout('amber', 'Bản nháp có thay đổi chưa lưu. Hãy bấm “Lưu bản nháp” trước.'); msg.scrollIntoView({ block: 'center' }); return; }
        if (b.dataset.act === 'publish') {
          const ok = await askDialog({ title: 'Xuất bản phiên bản ' + open.version + '?', html: '<p>Học viên mở trang từ bây giờ sẽ thấy phiên bản này. Phiên bản cũ được lưu trữ và kết quả đã có không thay đổi.</p>', options: [{ value: false, label: 'Chưa', cls: 'btn-soft' }, { value: true, label: 'Xuất bản', cls: 'btn-solid' }] });
          if (!ok) return;
        }
        run(b, 'Đang xử lý…', () => api('POST', 'admin/questions/' + id + '/versions/' + open.version + '/transition', { action: b.dataset.act, updatedAt: open.updatedAt }), 'Đã ghi nhận: ' + ACTION_LABEL[b.dataset.act].toLowerCase() + '.');
      }));
      const form = mount.querySelector('form');
      if (form) {
        form.addEventListener('input', () => { unsavedEdit = true; });
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const texts = [...form.querySelectorAll('[data-opt]')].map((x) => x.value.trim());
          const filled = texts.filter(Boolean);
          const picked = form.querySelector('input[name="adm-correct"]:checked');
          const correct = picked ? filled.indexOf(texts[Number(picked.value)]) : -1;
          if (correct < 0) { msg.innerHTML = callout('rose', 'Hãy chọn phương án đúng trong các phương án đã nhập.'); msg.scrollIntoView({ block: 'center' }); return; }
          run(form.querySelector('[type="submit"]'), 'Đang lưu…', () => api('PUT', 'admin/questions/' + id + '/versions/' + open.version, {
            q: form.querySelector('#adm-q').value, options: filled, correct,
            exp: form.querySelector('#adm-exp').value, src: form.querySelector('#adm-src').value, updatedAt: open.updatedAt
          }), 'Đã lưu bản nháp.');
        });
      }
    });
  }
  function editorHTML(v) {
    const slots = [0, 1, 2, 3, 4, 5];
    return '<form novalidate><label class="field-label" for="adm-q">Nội dung câu hỏi</label><textarea id="adm-q" class="input" rows="3" maxlength="1000" style="width:100%;">' + esc(v.q) + '</textarea>' +
      '<fieldset style="border:0; padding:0; margin:0.7rem 0;"><legend class="field-label">Phương án (chọn nút tròn ở phương án đúng, để trống ô không dùng)</legend>' +
      slots.map((i) => { const o = v.opts[i]; return '<div style="display:flex; gap:0.5rem; align-items:center; margin-bottom:0.35rem;"><input type="radio" name="adm-correct" value="' + i + '" aria-label="Phương án ' + (i + 1) + ' là đáp án"' + (o && o.id === v.answer ? ' checked' : '') + '><input class="input" data-opt aria-label="Nội dung phương án ' + (i + 1) + '" maxlength="500" style="flex:1; min-width:0;" value="' + (o ? esc(o.t) : '') + '"></div>'; }).join('') + '</fieldset>' +
      '<label class="field-label" for="adm-exp">Lời giải</label><textarea id="adm-exp" class="input" rows="4" maxlength="2000" style="width:100%;">' + esc(v.exp) + '</textarea>' +
      '<label class="field-label" for="adm-src" style="margin-top:0.6rem;">Nguồn</label><input id="adm-src" class="input" maxlength="200" style="width:100%;" value="' + esc(v.src) + '">' +
      '<div class="dialog-actions" style="margin-top:0.7rem;"><button type="submit" class="btn btn-primary btn-sm">Lưu bản nháp</button></div></form>';
  }
