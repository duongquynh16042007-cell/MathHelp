  // ---- TÀI KHOẢN ----
  const accountBtn = document.getElementById('btn-account');
  accountBtn.hidden = false;
  accountBtn.addEventListener('click', () => (account ? openAccountDialog() : openAuthDialog('login')));

  function showAccount() {
    accountBtn.textContent = account ? account.username : 'Đăng nhập';
    accountBtn.setAttribute('aria-label', account ? 'Tài khoản ' + account.username : 'Đăng nhập hoặc tạo tài khoản');
    const nav = document.querySelector('.main-nav');
    let tab = nav.querySelector('[data-view="admin"]');
    if (account && account.role === 'admin') {
      if (!tab) {
        tab = document.createElement('button');
        tab.type = 'button'; tab.className = 'nav-tab'; tab.dataset.view = 'admin'; tab.textContent = 'Quản trị';
        tab.addEventListener('click', () => renderView('admin'));
        nav.appendChild(tab);
      }
    } else if (tab) tab.remove();
  }
  function useAccount(me) {
    tutorInfo = me.tutor;
    account = me.user;
    if (account) {
      sync.version = 0; sync.epoch = 0;
      sync.accept(me.progress);
      sync.overlay();
      sync.show('saved');
      sync.adopt();
    }
    showAccount();
  }
  async function startBackend() {
    try { useAccount(await api('GET', 'me')); } catch (e) {
      showNotice('Chưa kiểm tra được trạng thái đăng nhập. Bạn đang học ở chế độ khách.', [{ label: 'Thử lại', run: () => location.reload() }]);
    }
  }

  const field = (id, label, type, auto, help) =>
    '<div style="margin-bottom:0.7rem;"><label class="field-label" for="' + id + '">' + label + '</label>' +
    '<input id="' + id + '" class="input" type="' + type + '" autocomplete="' + auto + '" required style="width:100%;"' + (help ? ' aria-describedby="' + id + '-help"' : '') + (type === 'text' ? ' autocapitalize="none" spellcheck="false"' : '') + '>' +
    (help ? '<div id="' + id + '-help" style="font-size:0.76rem; color:var(--ink-3); margin-top:0.2rem;">' + help + '</div>' : '') + '</div>';
  const valueOf = (d, id) => d.body.querySelector('#' + id).value;
  function formError(d, message, focusId) {
    d.body.querySelector('.form-msg').innerHTML = message ? callout('rose', esc(message)) : '';
    if (focusId) d.body.querySelector('#' + focusId).focus();
  }

  function openAuthDialog(mode) {
    const login = mode === 'login';
    const d = openDialog({
      title: login ? 'Đăng nhập' : 'Tạo tài khoản', width: 440,
      html: '<p style="font-size:0.88rem; color:var(--ink-2);">' + (login ? 'Tiếp tục học trên thiết bị này với tiến độ đã lưu.' : 'Tài khoản giúp lưu tiến độ và kết quả để học tiếp trên thiết bị khác.') + '</p>' +
        '<form novalidate>' +
          field('auth-user', 'Tên đăng nhập', 'text', 'username', login ? '' : '3–32 ký tự: chữ, số, dấu chấm, gạch ngang, gạch dưới.') +
          field('auth-pass', 'Mật khẩu', 'password', login ? 'current-password' : 'new-password', login ? '' : 'Ít nhất 8 ký tự.') +
          (login ? '' : field('auth-pass2', 'Nhập lại mật khẩu', 'password', 'new-password')) +
          '<div class="form-msg" role="alert" style="margin-bottom:0.7rem;"></div>' +
          '<div class="dialog-actions"><button type="button" class="btn btn-soft btn-sm" id="auth-switch">' + (login ? 'Tạo tài khoản mới' : 'Đã có tài khoản') + '</button>' +
          '<button type="submit" class="btn btn-solid btn-sm">' + (login ? 'Đăng nhập' : 'Tạo tài khoản') + '</button></div>' +
        '</form>' +
        '<p style="font-size:0.78rem; color:var(--ink-3); margin:0.8rem 0 0;">Chưa hỗ trợ khôi phục mật khẩu vì tài khoản không gắn với email đã xác minh. Hãy ghi nhớ mật khẩu.</p>'
    });
    d.body.querySelector('#auth-user').focus();
    d.body.querySelector('#auth-switch').addEventListener('click', () => { d.close(); openAuthDialog(login ? 'register' : 'login'); });
    d.body.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      formError(d, '');
      const username = valueOf(d, 'auth-user').trim(), password = valueOf(d, 'auth-pass');
      if (!username) { formError(d, 'Hãy nhập tên đăng nhập.', 'auth-user'); return; }
      if (!password) { formError(d, 'Hãy nhập mật khẩu.', 'auth-pass'); return; }
      if (!login && password !== valueOf(d, 'auth-pass2')) { formError(d, 'Hai lần nhập mật khẩu chưa giống nhau.', 'auth-pass2'); return; }
      const expired = account;
      let me;
      try {
        account = null; // yêu cầu này không gắn với tài khoản đã hết phiên
        me = await withBusy(d.body.querySelector('[type="submit"]'), 'Đang xử lý…', () => api('POST', mode, { username, password }));
      } catch (err) {
        account = expired;
        formError(d, err.message, 'auth-pass');
        return;
      }
      tell({ type: 'account', uid: me.user.id });
      if (expired) {
        if (expired.id !== me.user.id) { leaveAccountView(); return; }
        // Cùng tài khoản: giữ nguyên màn hình và gửi thay đổi còn chờ.
        account = me.user;
        d.close(); hideNotice();
        sync.accept(me.progress); sync.overlay(); sync.show('saving');
        await sync.flush();
        if (!sync.queueOps.length) sync.show('saved');
        refreshProgressViews();
        return;
      }
      d.close(); hideNotice();
      useAccount(me);
      loadExamDraft();
      showState();
      renderView('roadmap');
      offerGuestImport(false);
    });
  }

  /* ---- Nhập tiến độ khách ---- */
  function guestPayload() {
    const g = loadGuestState();
    const completed = CHAPTERS.map((c) => c.id).filter((id) => g.completed[id]);
    const solved = QUESTIONS.map((q) => q.id).filter((id) => g.quizCorrect[id]);
    const position = g.started ? { chapter: g.currentChapter, step: g.currentStep } : null;
    return completed.length || solved.length || position ? { completed, solved, position } : null;
  }
  /** asked = người học chủ động mở từ hộp thoại tài khoản. */
  async function offerGuestImport(asked) {
    const guest = guestPayload();
    if (!guest) { if (asked) openDialog({ title: 'Nhập tiến độ khách', html: '<p>Trình duyệt này không có tiến độ khách.</p>' }); return; }
    let p;
    try { p = await api('POST', 'guest-import', { ...guest, action: 'preview' }); } catch (e) {
      if (asked) openDialog({ title: 'Nhập tiến độ khách', html: '<p>' + esc(e.message) + '</p>' });
      return;
    }
    const nothing = !p.newChapters.length && !p.newSolved.length && !p.position;
    if (!asked && (p.decision || nothing)) return;
    if (nothing) { openDialog({ title: 'Nhập tiến độ khách', html: '<p>Mọi tiến độ khách trên trình duyệt này đã có trong tài khoản. Không có gì để nhập thêm.</p>' }); return; }
    const pick = await askDialog({
      title: 'Nhập tiến độ khách vào tài khoản?',
      html: '<p>Trình duyệt này có tiến độ học khi chưa đăng nhập. <strong>Chỉ nhập nếu đó là phần bạn đã học</strong>, nhất là trên máy dùng chung.</p>' +
        '<ul><li>Chương hoàn thành sẽ thêm: <strong>' + (p.newChapters.length ? p.newChapters.map((c) => 'Bài ' + c).join(', ') : 'không có') + '</strong></li>' +
        '<li>Câu đánh dấu đã giải sẽ thêm: <strong>' + p.newSolved.length + ' câu</strong>, ghi là chưa xác minh</li>' +
        (p.position ? '<li>Vị trí học: <strong>Bài ' + p.position.chapter + ', bước ' + (p.position.step + 1) + '</strong></li>' : '') +
        (p.duplicateChapters + p.duplicateSolved ? '<li>Bỏ qua vì đã có: ' + p.duplicateChapters + ' chương, ' + p.duplicateSolved + ' câu</li>' : '') + '</ul>' +
        '<p>Lượt trả lời và lịch sử đề của khách không được nhập. Tiến độ khách vẫn giữ nguyên trên trình duyệt.</p>',
      options: [{ value: 'import', label: 'Nhập vào tài khoản' }, { value: 'decline', label: 'Không nhập', cls: 'btn-primary' }]
    });
    if (!pick || !account) return;
    try {
      const out = await api('POST', 'guest-import', { ...guest, action: pick });
      if (sync.accept(out.progress)) { sync.overlay(); showState(); refreshProgressViews(); tell({ type: 'progress', uid: account.id, version: sync.version }); }
    } catch (e) {
      openDialog({ title: 'Chưa nhập được', html: '<p>' + esc(e.message) + ' Bạn có thể thử lại trong mục tài khoản, tiến độ không bị cộng dồn.</p>' });
    }
  }

  function openAccountDialog() {
    const d = openDialog({
      title: 'Tài khoản ' + account.username, width: 480,
      html: '<div style="display:grid; gap:0.5rem; margin-bottom:1rem;">' +
          '<button type="button" class="btn btn-soft" data-act="import">Nhập tiến độ khách trên trình duyệt này…</button>' +
          '<button type="button" class="btn btn-primary" data-act="logout">Đăng xuất</button>' +
          '<button type="button" class="btn btn-soft" data-act="logout-all">Đăng xuất khỏi mọi thiết bị</button>' +
        '</div>' +
        '<form novalidate><h3 style="font-size:1rem;">Đổi mật khẩu</h3>' +
          '<input type="text" autocomplete="username" value="' + esc(account.username) + '" hidden>' +
          field('pw-current', 'Mật khẩu hiện tại', 'password', 'current-password') +
          field('pw-new', 'Mật khẩu mới', 'password', 'new-password', 'Ít nhất 8 ký tự. Các thiết bị khác sẽ bị đăng xuất.') +
          field('pw-new2', 'Nhập lại mật khẩu mới', 'password', 'new-password') +
          '<div class="form-msg" role="alert" style="margin-bottom:0.7rem;"></div>' +
          '<div class="dialog-actions"><button type="submit" class="btn btn-solid btn-sm">Đổi mật khẩu</button></div></form>'
    });
    d.body.querySelector('[data-act="import"]').addEventListener('click', () => { d.close(); offerGuestImport(true); });
    d.body.querySelector('[data-act="logout"]').addEventListener('click', (e) => logout(d, e.currentTarget, 'logout'));
    d.body.querySelector('[data-act="logout-all"]').addEventListener('click', (e) => logout(d, e.currentTarget, 'logout-all'));
    d.body.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      formError(d, '');
      if (valueOf(d, 'pw-new') !== valueOf(d, 'pw-new2')) { formError(d, 'Hai lần nhập mật khẩu mới chưa giống nhau.', 'pw-new2'); return; }
      try {
        await withBusy(d.body.querySelector('[type="submit"]'), 'Đang đổi…', () => api('POST', 'password', { currentPassword: valueOf(d, 'pw-current'), newPassword: valueOf(d, 'pw-new') }));
      } catch (err) { formError(d, err.message, 'pw-current'); return; }
      e.target.reset();
      d.body.querySelector('.form-msg').innerHTML = callout('mint', '<strong>Đã đổi mật khẩu.</strong> Các thiết bị khác cần đăng nhập lại.');
    });
  }

  async function logout(d, btn, path) {
    const uid = account.id;
    formError(d, '');
    try {
      await withBusy(btn, 'Đang đăng xuất…', async () => {
        await sync.flush();
        if (sync.queueOps.length) {
          const drop = await askDialog({
            title: 'Còn thay đổi chưa lưu',
            html: '<p>Một số tiến độ chưa gửi được tới máy chủ. Nếu đăng xuất bây giờ, phần đó sẽ mất.</p>',
            options: [{ value: false, label: 'Ở lại để lưu', cls: 'btn-primary' }, { value: true, label: 'Bỏ thay đổi và đăng xuất' }]
          });
          if (!drop) throw new Error('Chưa đăng xuất. Hãy thử lưu lại trước.');
        }
        await api('POST', path, {});
      });
    } catch (e) { if (account) formError(d, e.message); return; }
    sync.forget(uid);
    forgetExamDraft(uid);
    tell({ type: 'account', uid: null });
    leaveAccountView();
  }
