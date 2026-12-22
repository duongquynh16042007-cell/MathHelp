/* ========================================================================
   HỘP THOẠI: giữ focus bên trong, trả focus khi đóng, Escape để đóng
   ======================================================================== */
const modalStack = [];
const isModalOpen = () => modalStack.length > 0;
const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])';

function refreshInert() {
  const top = modalStack[modalStack.length - 1];
  document.querySelectorAll('body > .skip-link, body > header, body > main, body > footer, body > .modal-backdrop, body > .notice-bar').forEach((el) => {
    el.inert = Boolean(top) && el !== top.el;
  });
}
function openModal(el, onClose, focusEl) {
  modalStack.push({ el, onClose, back: document.activeElement });
  el.hidden = false;
  refreshInert();
  const target = focusEl || el.querySelector('[autofocus]') || el.querySelector(FOCUSABLE);
  if (target) target.focus();
}
function closeModal(el) {
  const i = modalStack.findIndex((m) => m.el === el);
  if (i < 0) return;
  const [m] = modalStack.splice(i, 1);
  el.hidden = true;
  refreshInert();
  if (m.back && document.contains(m.back)) m.back.focus();
}
document.addEventListener('keydown', (e) => {
  const top = modalStack[modalStack.length - 1];
  if (!top) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); top.onClose(); return; }
  if (e.key !== 'Tab') return;
  const items = [...top.el.querySelectorAll(FOCUSABLE)].filter((x) => x.offsetParent !== null);
  if (!items.length) { e.preventDefault(); return; }
  const first = items[0], last = items[items.length - 1];
  if (!top.el.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
  else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

let dialogCount = 0;
/** Mở hộp thoại động. Trả về { el, body, close }. onClose chạy đúng một lần. */
function openDialog({ title, html, width = 520, onClose }) {
  const id = 'dialog-title-' + (++dialogCount);
  const el = document.createElement('div');
  el.className = 'modal-backdrop';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', id);
  el.innerHTML =
    '<div class="modal-box" style="max-width:' + width + 'px;">' +
      '<div class="dialog-head"><h2 id="' + id + '">' + esc(title) + '</h2>' +
      '<button type="button" class="btn btn-soft btn-sm dialog-x" aria-label="Đóng hộp thoại">Đóng ✕</button></div>' +
      '<div class="dialog-body">' + html + '</div>' +
    '</div>';
  document.body.appendChild(el);
  let open = true;
  const close = () => {
    if (!open) return;
    open = false;
    closeModal(el);
    el.remove();
    if (onClose) onClose();
  };
  el.querySelector('.dialog-x').addEventListener('click', close);
  el.addEventListener('mousedown', (e) => { if (e.target === el) close(); });
  const body = el.querySelector('.dialog-body');
  openModal(el, close, body.querySelector('[autofocus]') || body.querySelector('input, button') || undefined);
  return { el, body, close };
}
/** Hỏi lựa chọn. options: [{ value, label, cls }]. Đóng hộp thoại trả về null. */
function askDialog({ title, html, options }) {
  return new Promise((resolve) => {
    let picked = null;
    const d = openDialog({
      title,
      html: html + '<div class="dialog-actions">' + options.map((o, i) =>
        '<button type="button" class="btn ' + (o.cls || 'btn-soft') + ' btn-sm" data-i="' + i + '">' + esc(o.label) + '</button>').join('') + '</div>',
      onClose: () => resolve(picked)
    });
    d.body.querySelectorAll('.dialog-actions button').forEach((b) => b.addEventListener('click', () => {
      picked = options[Number(b.dataset.i)].value;
      d.close();
    }));
  });
}
const callout = (kind, html) => '<div class="callout callout-' + kind + '" style="margin:0;">' + html + '</div>';

/** Chạy việc bất đồng bộ cho một nút: khóa nút, đổi nhãn, luôn mở lại. */
async function withBusy(btn, label, fn) {
  const text = btn.textContent;
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  btn.textContent = label;
  try { return await fn(); } finally {
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
    btn.textContent = text;
  }
}
