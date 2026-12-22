  // ---- BẢN MÁY CHỦ: gọi API, đồng bộ tiến độ, trạng thái lưu ----
  class ApiFailure extends Error {
    constructor(status, code, message, data) { super(message); this.status = status; this.code = code; this.data = data || {}; }
  }
  async function api(method, path, body, timeoutMs) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    // Máy chủ từ chối nếu trình duyệt đã chuyển sang tài khoản khác.
    if (account) headers['X-MathHelp-User'] = String(account.id);
    let res, data;
    try {
      res = await fetch('/api/' + path, {
        method, headers, credentials: 'same-origin', signal: AbortSignal.timeout(timeoutMs || 20000),
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      data = await res.json();
    } catch (e) {
      throw new ApiFailure(0, 'NETWORK', 'Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.');
    }
    if (res.ok) return data;
    const err = data.error || {};
    if (err.code === 'SESSION_EXPIRED' && account) sync.expire();
    if (err.code === 'ACCOUNT_CHANGED') leaveAccountView();
    throw new ApiFailure(res.status, err.code, err.message || 'Máy chủ gặp lỗi. Hãy thử lại sau.', err);
  }

  /* Thông báo nằm dưới thanh điều hướng */
  function showNotice(text, buttons) {
    const bar = document.getElementById('notice-bar');
    bar.innerHTML = '<span>' + esc(text) + '</span>' + buttons.map((b, i) => '<button type="button" class="btn btn-soft btn-sm" data-i="' + i + '">' + esc(b.label) + '</button>').join('');
    bar.hidden = false;
    bar.querySelectorAll('button').forEach((el) => el.addEventListener('click', () => buttons[Number(el.dataset.i)].run()));
  }
  const hideNotice = () => { document.getElementById('notice-bar').hidden = true; };

  const TAB_ID = newRequestId();
  const PENDING = 'mathhelp_pending_v1:';
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('mathhelp') : null;
  const tell = (msg) => { if (channel) channel.postMessage(msg); };

  const sync = {
    queueOps: [], running: null, timer: 0, retryMs: 2000, version: 1, epoch: 1, state: 'saved', resetId: '', stored: true,

    pendingKey(uid) { return PENDING + uid + ':' + TAB_ID; },
    persist() {
      try {
        const key = this.pendingKey(account.id);
        if (this.queueOps.length) localStorage.setItem(key, JSON.stringify(this.queueOps)); else localStorage.removeItem(key);
        this.stored = true;
      } catch (e) { this.stored = false; }
    },
    /** Lấy lại thao tác chưa gửi của ĐÚNG tài khoản này từ lần mở trước. */
    adopt() {
      const prefix = PENDING + account.id + ':';
      try {
        Object.keys(localStorage).filter((k) => k.startsWith(prefix) && k !== this.pendingKey(account.id)).forEach((k) => {
          const ops = JSON.parse(localStorage.getItem(k));
          if (Array.isArray(ops)) ops.filter(isObject).forEach((op) => this.push(op));
          localStorage.removeItem(k);
        });
      } catch (e) { /* dữ liệu hỏng thì bỏ qua */ }
      this.queueOps.sort((a, b) => a.at - b.at);
      if (this.queueOps.length) { this.persist(); this.overlay(); this.schedule(0); }
    },
    forget(uid) {
      this.queueOps = [];
      try { Object.keys(localStorage).filter((k) => k.startsWith(PENDING + uid + ':')).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* không có gì để xóa */ }
    },

    push(op) {
      const same = (o) => o.type === op.type && o.chapter === (op.type === 'complete' ? op.chapter : o.chapter);
      const i = this.queueOps.findIndex(same);
      if (i >= 0) {
        const old = this.queueOps[i];
        if (old.at > op.at) return;
        this.queueOps.splice(i, 1);
        op = { ...op, base: Math.min(old.base, op.base) };
      }
      this.queueOps.push(op);
    },
    queue(op) {
      this.push({ ...op, base: this.version, epoch: this.epoch, client: TAB_ID, at: Date.now() });
      this.persist();
      if (this.state !== 'expired') { this.show('saving'); this.schedule(op.type === 'position' ? 500 : 50); }
    },
    schedule(ms) { clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), ms); },

    accept(view) {
      if (view.version < this.version && view.epoch <= this.epoch) return false;
      const news = view.version !== this.version || view.epoch !== this.epoch;
      if (view.epoch !== this.epoch) this.resetId = ''; // lần đặt lại sau phải là yêu cầu mới
      this.version = view.version; this.epoch = view.epoch;
      this.serverState = view.state;
      return news;
    },
    /** Trạng thái hiển thị = dữ liệu máy chủ + thao tác chưa gửi. */
    overlay() {
      const s = this.serverState;
      const before = { theme: appState.theme, reduceMotion: appState.reduceMotion };
      appState = { ...s, completed: { ...s.completed }, quizCorrect: {}, attempts: [], exams: [] };
      this.queueOps.forEach((op) => {
        if (op.type === 'complete') { if (op.value) appState.completed[op.chapter] = true; else delete appState.completed[op.chapter]; }
        else if (op.type === 'position') { appState.currentChapter = op.chapter; appState.currentStep = op.step; appState.started = true; }
        else if (op.type === 'prefs') { appState.theme = op.theme; appState.reduceMotion = op.reduceMotion; }
      });
      appState.reduceMotion = appState.reduceMotion || systemReducesMotion();
      if (before.theme !== appState.theme) applyTheme(appState.theme);
      if (before.reduceMotion !== appState.reduceMotion) applyMotion(appState.reduceMotion);
    },

    flush() {
      if (this.running) return this.running;
      if (!this.queueOps.length || !account || this.state === 'expired') return Promise.resolve();
      clearTimeout(this.timer);
      this.running = this.send().finally(() => {
        this.running = null;
        if (this.queueOps.length && this.state === 'saving') this.schedule(50);
      });
      return this.running;
    },
    async send() {
      const batch = this.queueOps.slice();
      const base = this.version;
      this.show('saving');
      let out;
      try {
        out = await api('PUT', 'progress', { ops: batch.map(({ at, ...op }) => ({ ...op, age: Math.min(Math.max(0, Date.now() - at), 366 * 86400000) })) });
      } catch (e) {
        if (!account) return;
        if (e.code === 'PROGRESS_WAS_RESET') { this.afterForeignReset(batch, e.data.progress); return; }
        if (e.status === 400) {
          // Máy chủ không nhận dữ liệu này; giữ lại sẽ chặn mọi lần lưu sau.
          this.queueOps = this.queueOps.filter((o) => !batch.includes(o));
          this.persist(); this.overlay(); refreshProgressViews();
          this.show('unsaved', e.message);
          return;
        }
        if (this.state !== 'expired') {
          this.show('unsaved', e.message);
          this.schedule(e.data.retryAfter ? e.data.retryAfter * 1000 : this.retryMs);
          this.retryMs = Math.min(this.retryMs * 2, 30000);
        }
        return;
      }
      if (!account) return;
      this.retryMs = 2000;
      const news = out.version > base + 1;
      this.accept(out);
      this.queueOps = this.queueOps.filter((o) => !batch.includes(o)).map((o) => ({ ...o, base: this.version, epoch: this.epoch }));
      this.persist();
      this.overlay();
      if (!this.queueOps.length) this.show('saved');
      tell({ type: 'progress', uid: account.id, version: this.version });
      if (news || out.conflicts.length) refreshProgressViews();
      if (out.conflicts.length) this.resolveConflicts(out.conflicts);
    },

    async resolveConflicts(conflicts) {
      const word = (v) => (v ? 'đã hoàn thành' : 'chưa hoàn thành');
      const pick = await askDialog({
        title: 'Tiến độ khác nhau giữa hai nơi',
        html: '<p>Các chương sau đã được thay đổi ở tab hoặc thiết bị khác, trái với thay đổi bạn vừa làm:</p><ul>' +
          conflicts.map((c) => '<li><strong>Bài ' + c.chapter + '</strong>: nơi khác ghi “' + word(c.server) + '”, bạn chọn “' + word(c.yours) + '”.</li>').join('') + '</ul><p>Những thay đổi không mâu thuẫn đã được lưu.</p>',
        options: [{ value: 'server', label: 'Giữ theo nơi khác', cls: 'btn-primary' }, { value: 'mine', label: 'Dùng thay đổi của tôi' }]
      });
      if (pick === 'mine' && account) { conflicts.forEach((c) => actions.setCompleted(c.chapter, c.yours)); refreshProgressViews(); }
    },
    async afterForeignReset(batch, view) {
      const marks = batch.filter((o) => o.type === 'complete');
      this.queueOps = this.queueOps.filter((o) => o.type === 'prefs').map((o) => ({ ...o, base: view.version, epoch: view.epoch }));
      this.version = 0;
      this.accept(view);
      this.persist(); this.overlay();
      this.show(this.queueOps.length ? 'saving' : 'saved');
      refreshProgressViews();
      if (!marks.length) return;
      const pick = await askDialog({
        title: 'Tiến độ đã được đặt lại ở nơi khác',
        html: '<p>Thay đổi của bạn ở ' + marks.map((o) => '<strong>Bài ' + o.chapter + '</strong>').join(', ') + ' được thực hiện trên tiến độ cũ nên chưa được lưu.</p>',
        options: [{ value: 'server', label: 'Giữ bản đã đặt lại', cls: 'btn-primary' }, { value: 'mine', label: 'Áp dụng lại thay đổi của tôi' }]
      });
      if (pick === 'mine' && account) { marks.forEach((o) => actions.setCompleted(o.chapter, o.value)); refreshProgressViews(); }
    },

    async reset() {
      await this.flush();
      if (this.queueOps.length) throw new Error('Còn thay đổi chưa lưu được. Hãy thử lại khi có kết nối.');
      this.resetId = this.resetId || newRequestId();
      let out;
      try {
        out = await api('PUT', 'progress', { ops: [{ type: 'reset', id: this.resetId, base: this.version, epoch: this.epoch, client: TAB_ID, age: 0 }] });
      } catch (e) {
        if (e.status === 409 && e.data.progress) {
          this.resetId = '';
          this.accept(e.data.progress); this.overlay(); refreshProgressViews();
        }
        throw e;
      }
      this.resetId = '';
      this.accept(out); this.overlay(); this.show('saved');
      tell({ type: 'progress', uid: account.id, version: this.version });
    },
    async clearHistory() {
      const out = await api('DELETE', 'results', { confirm: 'XOA_LICH_SU' });
      if (this.accept(out.progress)) this.overlay();
      tell({ type: 'progress', uid: account.id, version: this.version });
    },

    /** Lấy thay đổi từ tab hoặc thiết bị khác. */
    async pull() {
      if (!account || this.running || this.queueOps.length || this.state === 'expired') return;
      const uid = account.id;
      let view;
      try { view = await api('GET', 'progress'); } catch (e) { return; }
      if (!account || account.id !== uid || this.running) return;
      if (this.accept(view)) { this.overlay(); refreshProgressViews(); }
    },

    expire() {
      clearTimeout(this.timer);
      this.show('expired');
      showNotice('Phiên đăng nhập đã hết hạn.' + (this.queueOps.length ? ' Thay đổi chưa lưu được giữ trên trình duyệt này và sẽ gửi khi bạn đăng nhập lại đúng tài khoản.' : ''), [
        { label: 'Đăng nhập lại', run: () => openAuthDialog('login') },
        { label: 'Về chế độ khách', run: () => leaveAccountView() }
      ]);
    },
    show(state, message) {
      this.state = state;
      const el = document.getElementById('save-status');
      el.hidden = !account;
      const labels = { saving: 'Đang lưu…', saved: '✓ Đã lưu', unsaved: '! Chưa lưu', expired: '! Chưa lưu' };
      const text = document.getElementById('save-text');
      const label = state === 'expired' && !this.queueOps.length ? 'Hết phiên' : labels[state];
      if (text.textContent !== label) text.textContent = label;
      text.className = 'pill ' + (state === 'saved' ? 'pill-mint' : state === 'saving' ? '' : 'pill-rose');
      text.title = message || '';
      document.getElementById('save-retry').hidden = state !== 'unsaved';
    }
  };
  document.getElementById('save-retry').addEventListener('click', () => { if (sync.queueOps.length) sync.flush(); else { sync.show('saved'); sync.pull(); } });
  window.addEventListener('online', () => sync.flush());
  window.addEventListener('beforeunload', (e) => { if (account && sync.queueOps.length && !sync.stored) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') sync.pull(); else sync.flush();
  });
  window.addEventListener('focus', () => sync.pull());
  setInterval(() => { if (document.visibilityState === 'visible') sync.pull(); }, 60000);
  // Trang được khôi phục bằng nút Quay lại: tải lại để không hiện dữ liệu của phiên trước.
  window.addEventListener('pageshow', (e) => { if (e.persisted) leaveAccountView(); });
  if (channel) channel.onmessage = ({ data }) => {
    if (data.type === 'progress' && account && data.uid === account.id && data.version !== sync.version) sync.pull();
    if (data.type === 'account' && data.uid !== (account ? account.id : null)) {
      if (account) { if (data.uid === null) forgetExamDraft(account.id); leaveAccountView(); }
      else showNotice('Bạn đã đăng nhập ở tab khác.', [{ label: 'Tải lại để dùng tài khoản', run: () => location.reload() }, { label: 'Để sau', run: hideNotice }]);
    }
  };

  /** Xóa mọi dữ liệu tài khoản khỏi trang rồi tải lại. */
  function leaveAccountView() {
    unsavedEdit = false;
    account = null;
    clearTimeout(sync.timer);
    runCleanups();
    mainRoot.innerHTML = '';
    document.querySelectorAll('body > .modal-backdrop').forEach((el) => { el.hidden = true; });
    location.replace('/');
  }

  accountActions = { queue: (op) => sync.queue(op), reset: () => sync.reset(), clearHistory: () => sync.clearHistory() };

  let tutorInfo = { ai: false };
  const answerBody = (q, option) => ({ questionId: q.id, version: q.version, option });
  backend = {
    check: (q, option) => api('POST', 'check', answerBody(q, option)),
    async grade(q, option, requestId) {
      if (account) return api('POST', 'attempts', { ...answerBody(q, option), requestId });
      const r = await api('POST', 'check', answerBody(q, option));
      recordGuestAttempts([r]);
      return r;
    },
    async submitExam(answers, requestId) {
      if (account) return api('POST', 'exams', { requestId, answers });
      // Khách: chấm từng câu, không lưu trên máy chủ. Câu trống vẫn cần lời giải nên gửi phương án bất kỳ để lấy.
      const graded = await Promise.all(answers.map(async (a) => {
        const q = questionById(a.questionId);
        const r = await api('POST', 'check', answerBody(q, a.option || q.opts[0].id));
        return a.option ? r : { ...r, option: null, blank: true, correct: false };
      }));
      const out = { correct: graded.filter((r) => r.correct).length, blank: graded.filter((r) => r.blank).length, total: graded.length, answers: graded };
      recordGuestAttempts(graded, out);
      return out;
    },
    async results() { return account ? api('GET', 'results') : guestResults(); },
    async exam(id) { return account ? api('GET', 'exams/' + id) : guestExam(id); },
    aiAvailable: () => tutorInfo.ai,
    async tutor(p) {
      try { return await api('POST', 'tutor', p, 130000); } catch (e) {
        if (e.status === 0 || e.status >= 500) return localTutor(p, 'Không kết nối được máy chủ.');
        throw e;
      }
    }
  };
