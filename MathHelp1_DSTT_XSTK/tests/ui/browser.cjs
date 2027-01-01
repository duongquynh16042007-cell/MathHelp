'use strict';
// Điều khiển Chrome hoặc Edge có sẵn trên máy qua DevTools, không cần cài thêm gói.
// Trình duyệt dùng hồ sơ tạm và chỉ phân giải được 127.0.0.1, nên không gửi gì ra ngoài.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const candidates = [
  process.env.MATHHELP_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium'
];
const executable = candidates.find(file => file && fs.existsSync(file));
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function launch() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'mathhelp-ui-'));
  const child = spawn(executable, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking',
    '--disable-component-update', '--disable-sync', '--mute-audio', '--force-color-profile=srgb',
    '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise((resolve, reject) => {
    let log = '';
    const timer = setTimeout(() => reject(new Error('Trình duyệt không khởi động: ' + log)), 20000);
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('exit', code => {
      clearTimeout(timer);
      reject(new Error('Trình duyệt đã dừng khi khởi động (' + code + '). ' + log.slice(-400)));
    });
    child.stderr.on('data', chunk => {
      log += chunk;
      const found = log.match(/ws:\/\/\S+/);
      if (found) { clearTimeout(timer); resolve(found[0]); }
    });
  });
  const socket = new WebSocket(address);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let sequence = 0;
  const waiting = new Map();
  const sessions = new Map();
  socket.onclose = () => {
    for (const task of waiting.values()) task.reject(new Error('Đã mất kết nối với trình duyệt kiểm thử.'));
    waiting.clear();
  };
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const task = waiting.get(message.id);
      if (!task) return;
      waiting.delete(message.id);
      if (message.error) task.reject(new Error(message.error.message)); else task.resolve(message.result);
    } else sessions.get(message.sessionId)?.(message.method, message.params);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (socket.readyState !== WebSocket.OPEN) return reject(new Error('Trình duyệt đã đóng khi gọi ' + method));
    const id = ++sequence;
    const timer = setTimeout(() => {
      waiting.delete(id);
      reject(new Error('Quá 30 giây chờ trình duyệt thực hiện ' + method));
    }, 30000);
    waiting.set(id, {
      resolve(value) { clearTimeout(timer); resolve(value); },
      reject(error) { clearTimeout(timer); reject(error); }
    });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });

  // Mỗi ngữ cảnh có cookie và bộ nhớ riêng, tương đương một trình duyệt khác.
  async function context() {
    const { browserContextId } = await send('Target.createBrowserContext');
    return { page: () => open(browserContextId), close: () => send('Target.disposeBrowserContext', { browserContextId }) };
  }

  async function open(browserContextId) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const errors = [];
    const requests = new Map();
    let paused = null;
    sessions.set(sessionId, (method, p) => {
      if (method === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
      if (method === 'Network.responseReceived') requests.set(p.requestId, { url: p.response.url, status: p.response.status, type: p.type, bytes: 0 });
      if (method === 'Network.loadingFinished' && requests.has(p.requestId)) requests.get(p.requestId).bytes = p.encodedDataLength;
      if (method === 'Page.javascriptDialogOpening') call('Page.handleJavaScriptDialog', { accept: true });
      if (method === 'Fetch.requestPaused') paused?.(p);
    });
    await Promise.all([call('Page.enable'), call('Runtime.enable'), call('Network.enable'), call('DOM.enable')]);

    const page = {
      call, errors, requests,
      async eval(fn, ...args) {
        const source = typeof fn === 'string' ? fn : '(' + fn + ')(...' + JSON.stringify(args) + ')';
        const { result, exceptionDetails } = await call('Runtime.evaluate', { expression: source, awaitPromise: true, returnByValue: true, userGesture: true });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
        return result.value;
      },
      async until(fn, ...args) {
        let last;
        for (const end = Date.now() + 9000; Date.now() < end; await wait(40)) {
          try { if (await page.eval(fn, ...args)) return; last = ''; } catch (error) { last = error.message; }
        }
        throw new Error('Quá 9 giây chờ ' + String(fn).slice(0, 200) + ' ' + JSON.stringify(args) + ' ' + last);
      },
      async goto(url) {
        const mark = Math.random();
        await page.eval(value => { window.__left = value; }, mark).catch(() => {});
        await call('Page.navigate', { url });
        // Chỉ đổi phần # thì trang không tải lại, nên biến đánh dấu vẫn còn.
        await page.until((value, target) => document.readyState === 'complete' && (window.__left !== value || location.href === target), mark, url);
      },
      visible: selector => page.until(s => { const el = document.querySelector(s); return !!el && el.getClientRects().length > 0; }, selector),
      async center(selector) {
        await page.visible(selector);
        return page.eval(s => {
          const el = document.querySelector(s);
          el.scrollIntoView({ block: 'center', behavior: 'instant' });
          const r = el.getBoundingClientRect();
          return [r.x + r.width / 2, r.y + r.height / 2];
        }, selector);
      },
      async mouse(type, x, y, extra = {}) { await call('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...extra }); },
      // Bấm bằng chuột thật tại tâm phần tử. Phần tử bị che sẽ làm kiểm thử hỏng.
      async click(selector) {
        const [x, y] = await page.center(selector);
        const covered = await page.eval((s, px, py) => {
          const hit = document.elementFromPoint(px, py), el = document.querySelector(s);
          return el.contains(hit) || hit?.contains(el) || hit?.closest('label')?.contains(el) ? '' : (hit?.outerHTML || 'ngoài khung').slice(0, 160);
        }, selector, x, y);
        if (covered) throw new Error(selector + ' bị che bởi ' + covered);
        await page.mouse('mousePressed', x, y);
        await page.mouse('mouseReleased', x, y);
      },
      async fill(selector, value) {
        await page.visible(selector);
        await page.eval(s => { const el = document.querySelector(s); el.focus(); el.select?.(); }, selector);
        await call('Input.insertText', { text: value });
      },
      set: (selector, value) => page.eval((s, v) => {
        const el = document.querySelector(s);
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, selector, value),
      async key(name, modifiers = 0) {
        const code = { ArrowLeft: 37, ArrowRight: 39, ArrowUp: 38, ArrowDown: 40, Enter: 13, Escape: 27, Tab: 9, ' ': 32 }[name] || name.toUpperCase().charCodeAt(0);
        const text = name === 'Enter' ? '\r' : name.length === 1 && !modifiers ? name : undefined;
        await call('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code: name, windowsVirtualKeyCode: code, modifiers, text });
        await call('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code: name, windowsVirtualKeyCode: code, modifiers });
      },
      viewport: (width, height, mobile = false) => Promise.all([
        call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }),
        call('Emulation.setTouchEmulationEnabled', { enabled: mobile })
      ]),
      media: features => call('Emulation.setEmulatedMedia', { features: Object.entries(features).map(([name, value]) => ({ name, value })) }),
      // pattern: mẫu địa chỉ. handler nhận yêu cầu bị giữ lại; gọi page.call('Fetch.…') để trả lời.
      async intercept(pattern, handler) {
        paused = handler;
        await call(handler ? 'Fetch.enable' : 'Fetch.disable', handler ? { patterns: [{ urlPattern: pattern }] } : {});
      },
      async shot(file, full = false) {
        const { data } = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full, ...(full && {
          clip: { x: 0, y: 0, scale: 1, width: await page.eval(() => innerWidth), height: await page.eval(() => document.documentElement.scrollHeight) } }) });
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, Buffer.from(data, 'base64'));
      },
      close: () => send('Target.closeTarget', { targetId })
    };
    return page;
  }

  return {
    context,
    async close() {
      const gone = child.exitCode !== null ? Promise.resolve() : new Promise(resolve => child.once('exit', resolve));
      await Promise.race([send('Browser.close').catch(() => {}), wait(2000)]);
      if (child.exitCode === null) { await Promise.race([gone, wait(4000)]); child.kill(); }
      try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }); } catch { /* Windows có thể còn giữ tệp tạm. */ }
    }
  };
}

// Máy chủ thử nghiệm: cơ sở dữ liệu tạm, không khóa AI, mọi lời gọi ra ngoài đều bị coi là lỗi.
async function serve(t, { key = '', request, database } = {}) {
  const { createServer } = require('../../server.cjs');
  const calls = [];
  const server = createServer(() => ({ key, model: 'thu-nghiem' }), async (...args) => {
    calls.push(args);
    if (!request) throw new Error('Kiểm thử không được gọi dịch vụ ngoài');
    return request(...args);
  }, database);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t?.after(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); });
  return { origin: 'http://127.0.0.1:' + server.address().port, calls, server };
}

module.exports = { launch, serve, executable, wait };
