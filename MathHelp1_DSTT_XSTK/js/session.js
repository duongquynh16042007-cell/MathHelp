// Được máy chủ chèn trước storage.js. Bản tĩnh không nạp tệp này.
(function () {
  'use strict';
  const node = document.getElementById('mh-session');
  const session = JSON.parse(node.textContent);
  node.remove();
  const signalKey = 'mathhelp_session_changed';
  const pendingKey = 'mathhelp_pending_save';
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('mathhelp_saved') : null;
  let waiting = null;        // Bản mới nhất chưa gửi.
  let pump = null;           // Lượt gửi đang chạy.
  let sent = [];             // Các bản đã gửi mà chưa được xác nhận.
  let blocked = false;       // Bản trên máy chủ đã khác, chỉ tải lại mới gỡ được.

  async function request(action, payload = {}) {
    try {
      const body = JSON.stringify({ ...payload, owner: session.user?.id });
      const response = await fetch('/api/account/' + action, {
        method: 'POST', headers: {'Content-Type':'application/json'}, body,
        keepalive: action === 'save' && new Blob([body]).size < 60000,
        signal: AbortSignal.timeout(15000)
      });
      return await response.json();
    } catch {
      return {ok:false, error:'Không kết nối được máy chủ MathHelp trên máy này.'};
    }
  }
  function signal() {
    try { localStorage.setItem(signalKey, String(Date.now())); } catch {}
  }
  const canonical = s => JSON.stringify([s.lastCourseId, s.progressByCourse, s.feedbackNotes, s.settings]);
  // Giữ bản chưa được máy chủ xác nhận trong tab này, để chuyển trang nhanh hoặc mất kết nối không làm mất bài.
  function remember(state) {
    try {
      if (!state) return sessionStorage.removeItem(pendingKey);
      sessionStorage.setItem(pendingKey, JSON.stringify({ owner:session.user.id, revision:session.revision, state, sent }));
    } catch {}
  }
  function showError(message, retry) {
    let notice = document.getElementById('session-error');
    if (!notice) {
      notice = document.createElement('div');
      notice.id = 'session-error';
      notice.className = 'callout callout-err';
      notice.setAttribute('role','alert');
      document.body.prepend(notice);
    }
    const reload = document.createElement('button');
    reload.className = 'btn btn-secondary btn-sm';
    reload.textContent = retry ? 'Thử lại' : 'Tải lại';
    reload.onclick = () => {
      if (retry) return retry();
      remember(null);
      location.reload();
    };
    notice.replaceChildren('Chưa lưu. ' + message + ' ', reload);
    if (session.user && session.state) {
      const backup = document.createElement('button');
      backup.className = 'btn btn-secondary btn-sm';
      backup.textContent = 'Sao lưu trước khi tải lại';
      backup.onclick = () => {
        const link = document.createElement('a');
        link.download = 'MathHelp-chua-luu.json';
        link.href = URL.createObjectURL(new Blob([window.MathHelpStorage.exportAllData()], {type:'application/json'}));
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      };
      notice.append(' ',backup);
    }
  }
  async function signIn(action, input) {
    const result = await request(action,input);
    if (result.ok) {
      if (!session.user && window.MathHelpStorage.getCurrentUser()) window.MathHelpStorage.logoutAccount();
      session.user = result.user;
      if (action==='register') session.revision=0;
      session.state = { lastCourseId:result.lastCourseId };
      signal();
    }
    return result;
  }
  async function signOut() {
    await flush();
    const result = await request('logout');
    if (result.ok || result.error?.includes('hết hạn')) { signal(); return true; }
    showError(result.error);
    return false;
  }
  async function update(action, input) {
    const result = await request(action, input);
    if (result.ok) {
      session.user = result.user;
      window.dispatchEvent(new CustomEvent('mathhelp:statechange',{detail:{kind:'account'}}));
    }
    return result;
  }
  // Mỗi lúc chỉ có một yêu cầu lưu. Các thay đổi trong lúc chờ được gộp vào bản mới nhất.
  function save(state) {
    session.state = state;
    waiting = state;
    remember(state);
    start();
  }
  function start() {
    if (pump || blocked || !waiting) return;
    pump = {};
    pump.done = send().finally(() => { pump = null; });
  }
  async function send() {
    while (waiting) {
      const state = waiting;
      waiting = null;
      const ours = sent;
      sent = [canonical(state), ...ours].slice(0, 3);
      remember(state);
      let result = await request('save', { state, revision:session.revision });
      // Bản trên máy chủ chính là bản tab này đã gửi trước đó và tới muộn, nên gửi tiếp được.
      if (result.conflict && result.state && ours.includes(canonical(result.state))) {
        session.revision = result.revision;
        result = await request('save', { state, revision:session.revision });
      }
      if (!result.ok) {
        waiting = waiting || state;
        blocked = result.conflict === true;
        showError(result.error, blocked ? null : () => { document.getElementById('session-error')?.remove(); start(); });
        return false;
      }
      session.revision = result.revision;
      sent = [];
      remember(waiting);
      document.getElementById('session-error')?.remove();
      channel?.postMessage({ owner:session.user.id, revision:session.revision, state });
    }
    return true;
  }
  async function flush() {
    start();
    return pump ? pump.done : !waiting;
  }
  // Tab khác của cùng tài khoản vừa lưu thì nhận bản đó, tránh báo xung đột giả.
  if (channel) channel.onmessage = ({ data }) => {
    if (!session.user || data.owner !== session.user.id || waiting || pump || data.revision <= session.revision) return;
    session.state = data.state;
    session.revision = data.revision;
    window.dispatchEvent(new CustomEvent('mathhelp:statechange', { detail:{ kind:'remote' } }));
  };
  // Trang trước rời đi khi chưa lưu xong: gửi tiếp nếu máy chủ chưa có thay đổi nào khác.
  function resume() {
    let left;
    try { left = JSON.parse(sessionStorage.getItem(pendingKey)); } catch {}
    if (!left || !session.user || left.owner !== session.user.id) return;
    sent = Array.isArray(left.sent) ? left.sent : [];
    const landed = canonical(session.state);
    if (landed === canonical(left.state)) { sent = []; return remember(null); }
    if (session.revision === left.revision || sent.includes(landed)) return save(left.state);
    session.state = left.state;
    waiting = left.state;
    blocked = true;
    const show = () => showError('Dữ liệu đã đổi ở phiên khác. Hãy tải lại để nhận bản mới.');
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
  }
  window.addEventListener('storage', e => { if (e.key === signalKey) location.reload(); });
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  function endSession() { remember(null); signal(); location.replace('login.html'); }
  window.MathHelpSession = Object.assign(session,{request,signIn,signOut,save,update,flush,endSession});
  resume();
})();
