import { createHash } from 'node:crypto';
import http from 'node:http';
import { buildServerAssets, buildServerPage } from '../src/bundle.mjs';
import { createAdmin } from './admin.mjs';
import { createAuth } from './auth.mjs';
import { publicQuestions } from './content.mjs';
import { schemaVersion } from './db.mjs';
import { ApiError, badRequest, notFound } from './errors.mjs';
import { createPractice } from './practice.mjs';
import { createProgress } from './progress.mjs';
import { createLimiter } from './limiter.mjs';
import { createTutor } from './tutor.mjs';
import { usernameKey } from './migrations.mjs';

const MAX_BODY = 64 * 1024;
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

export function createApp({ db, config, provider = null, now = Date.now }) {
  const progress = createProgress(db, now);
  const auth = createAuth(db, { now, sessionDays: config.sessionDays, progress });
  const practice = createPractice(db, { now, progress });
  const admin = createAdmin(db, { now });
  const tutor = createTutor(db, { now, config: config.tutor, provider });
  const limiter = createLimiter(now);
  const cookieName = config.secureCookies ? '__Host-mh_session' : 'mh_session';

  const assets = buildServerAssets();
  const tag = createHash('sha256').update(assets.js + assets.css).digest('hex').slice(0, 12);
  let page = null;
  const getPage = () => (page ??= buildServerPage(publicQuestions(db), tag));

  // ----- Nguồn yêu cầu -----
  let origins;
  function allowedOrigins() {
    if (origins) return origins;
    const port = server.address() ? server.address().port : config.port;
    origins = new Set([`http://127.0.0.1:${port}`, `http://localhost:${port}`, ...config.extraOrigins]);
    if (config.publicOrigin) origins.add(config.publicOrigin);
    return origins;
  }
  function checkHost(req) {
    const host = (req.headers.host || '').toLowerCase();
    if (![...allowedOrigins()].some((o) => new URL(o).host === host)) {
      throw new ApiError(421, 'BAD_HOST', 'Địa chỉ truy cập này chưa được cấu hình cho máy chủ.');
    }
  }
  function checkWriteOrigin(req) {
    if (!allowedOrigins().has(req.headers.origin || '')) throw new ApiError(403, 'BAD_ORIGIN', 'Yêu cầu đến từ nguồn không được phép.');
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) throw new ApiError(415, 'BAD_CONTENT_TYPE', 'Yêu cầu phải ở dạng JSON.');
  }
  function clientIp(req) {
    if (config.trustProxy) {
      const last = String(req.headers['x-forwarded-for'] || '').split(',').pop().trim();
      if (last) return last;
    }
    return req.socket.remoteAddress || '';
  }

  // ----- Phiên -----
  function readToken(req) {
    for (const part of (req.headers.cookie || '').split(';')) {
      const i = part.indexOf('=');
      if (part.slice(0, i).trim() === cookieName) return part.slice(i + 1).trim();
    }
    return '';
  }
  const cookie = (token) => [
    `${cookieName}=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Lax',
    `Max-Age=${token ? config.sessionDays * 86400 : 0}`, ...(config.secureCookies ? ['Secure'] : [])
  ].join('; ');

  async function readBody(req) {
    const tooLarge = () => new ApiError(413, 'TOO_LARGE', 'Dữ liệu gửi lên quá lớn.');
    if (Number(req.headers['content-length']) > MAX_BODY) throw tooLarge();
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > MAX_BODY) throw tooLarge();
      chunks.push(c);
    }
    if (!size) return {};
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw badRequest('Nội dung gửi lên không phải JSON hợp lệ.', 'INVALID_JSON'); }
  }

  const me = (user) => ({
    user: user ? auth.publicUser(user) : null,
    progress: user ? progress.get(user.id) : null,
    tutor: tutor.status()
  });
  const id = (s) => { const n = Number(s); if (!Number.isSafeInteger(n) || n < 1) throw notFound(); return n; };

  // [phương thức, đường dẫn, quyền, xử lý]; quyền: 'public' | 'user' | 'admin'
  const routes = [
    ['GET', /^\/api\/health$/, 'public', () => {
      db.prepare('SELECT 1').get();
      return { status: 'ok', schema: schemaVersion(db), questions: publicQuestions(db).length };
    }],
    ['GET', /^\/api\/me$/, 'public', ({ user }) => me(user)],
    ['POST', /^\/api\/register$/, 'public', async ({ body, ip, setCookie }) => {
      limiter.take('register:' + ip, config.limits.registerPerIp);
      const r = await auth.register(body);
      setCookie(cookie(r.token));
      return { status: 201, data: me(r.user) };
    }],
    ['POST', /^\/api\/login$/, 'public', async ({ body, ip, token, setCookie }) => {
      const key = 'login:' + usernameKey(String((body && body.username) || '').slice(0, 200)) + '|' + ip;
      limiter.take('login-ip:' + ip, config.limits.loginPerIp);
      limiter.take(key, config.limits.loginPerUser);
      const r = await auth.login(body, token);
      limiter.reset(key);
      setCookie(cookie(r.token));
      return me(r.user);
    }],
    ['POST', /^\/api\/logout$/, 'public', ({ token, setCookie }) => { auth.logout(token); setCookie(cookie('')); return { ok: true }; }],
    ['POST', /^\/api\/logout-all$/, 'user', ({ user, setCookie }) => { auth.logoutAll(user.id); setCookie(cookie('')); return { ok: true }; }],
    ['POST', /^\/api\/password$/, 'user', async ({ user, body, setCookie }) => {
      limiter.take('password:' + user.id, config.limits.loginPerUser);
      setCookie(cookie(await auth.changePassword(user, body)));
      return { ok: true };
    }],
    ['GET', /^\/api\/progress$/, 'user', ({ user }) => progress.get(user.id)],
    ['PUT', /^\/api\/progress$/, 'user', ({ user, body }) => progress.apply(user.id, body)],
    ['POST', /^\/api\/guest-import$/, 'user', ({ user, body }) => progress.importGuest(user.id, body)],
    ['POST', /^\/api\/check$/, 'public', ({ body }) => practice.check(body)],
    ['POST', /^\/api\/attempts$/, 'user', ({ user, body }) => practice.submit(user.id, body)],
    ['POST', /^\/api\/exams$/, 'user', ({ user, body }) => practice.submitExam(user.id, body)],
    ['GET', /^\/api\/exams\/(\d+)$/, 'user', ({ user, params }) => practice.exam(user.id, id(params[0]))],
    ['GET', /^\/api\/results$/, 'user', ({ user }) => practice.results(user.id)],
    ['DELETE', /^\/api\/results$/, 'user', ({ user, body }) => practice.clearHistory(user.id, body)],
    ['POST', /^\/api\/tutor$/, 'public', ({ user, body, ip }) => {
      limiter.take('tutor:' + (user ? 'u' + user.id : ip), user ? config.limits.tutorPerUser : config.limits.tutorPerIp);
      return tutor.reply(user, body);
    }],
    ['GET', /^\/api\/admin\/questions$/, 'admin', () => ({ questions: admin.list() })],
    ['GET', /^\/api\/admin\/questions\/(\w+)$/, 'admin', ({ params }) => ({ versions: admin.versions(params[0]) })],
    ['POST', /^\/api\/admin\/questions\/(\w+)\/drafts$/, 'admin', ({ user, params, body }) => ({ status: 201, data: admin.createDraft(user.id, params[0], body) })],
    ['PUT', /^\/api\/admin\/questions\/(\w+)\/versions\/(\d+)$/, 'admin', ({ user, params, body }) => admin.update(user.id, params[0], id(params[1]), body)],
    ['POST', /^\/api\/admin\/questions\/(\w+)\/versions\/(\d+)\/transition$/, 'admin', ({ user, params, body }) => {
      const out = admin.transition(user.id, params[0], id(params[1]), body);
      page = null;
      return out;
    }],
    ['GET', /^\/api\/admin\/audit$/, 'admin', () => ({ entries: admin.audit() })]
  ];

  async function handleApi(req, res, pathname) {
    const matches = routes.filter((r) => r[1].test(pathname));
    if (!matches.length) throw notFound('Không có đường dẫn API này.');
    const route = matches.find((r) => r[0] === req.method);
    if (!route) {
      res.setHeader('Allow', matches.map((r) => r[0]).join(', '));
      throw new ApiError(405, 'METHOD_NOT_ALLOWED', 'Phương thức này không được hỗ trợ.');
    }
    const ip = clientIp(req);
    const write = req.method !== 'GET';
    if (write) checkWriteOrigin(req);
    const token = readToken(req);
    const session = () => {
      const user = auth.session(token);
      // Tab còn mở của tài khoản A không được ghi vào tài khoản B vừa đăng nhập trên cùng trình duyệt.
      const expected = req.headers['x-mathhelp-user'];
      if (expected && user && String(user.id) !== expected) {
        throw new ApiError(409, 'ACCOUNT_CHANGED', 'Trình duyệt đã chuyển sang tài khoản khác. Hãy tải lại trang.');
      }
      if (route[2] !== 'public' && !user) throw new ApiError(401, 'SESSION_EXPIRED', 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.');
      if (route[2] === 'admin' && user.role !== 'admin') throw new ApiError(403, 'FORBIDDEN', 'Bạn không có quyền quản trị học liệu.');
      return user;
    };
    const early = session();
    // Đếm theo tài khoản: cả lớp dùng chung một địa chỉ mạng không chặn lẫn nhau.
    if (write) limiter.take('write:' + (early ? 'u' + early.id : ip), early ? config.limits.writePerUser : config.limits.writePerIp);
    const body = write ? await readBody(req) : null;
    // Đọc lại sau khi nhận xong nội dung, phòng khi phiên vừa bị thu hồi.
    const user = session();
    const out = await route[3]({
      user, body, ip, token, params: pathname.match(route[1]).slice(1), setCookie: (c) => res.setHeader('Set-Cookie', c)
    });
    const wrapped = out && typeof out.status === 'number' && 'data' in out;
    const text = JSON.stringify(wrapped ? out.data : out);
    if (!write) {
      const etag = '"' + createHash('sha256').update(text).digest('base64url').slice(0, 22) + '"';
      res.setHeader('ETag', etag);
      if (req.headers['if-none-match'] === etag) { res.writeHead(304); res.end(); return; }
    }
    send(res, wrapped ? out.status : 200, 'application/json; charset=utf-8', text);
  }

  function send(res, status, type, text) {
    res.writeHead(status, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(text) });
    res.end(res.req.method === 'HEAD' ? undefined : text);
  }

  async function handle(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', CSP);
    res.setHeader('Cache-Control', 'no-store');
    if (config.secureCookies) res.setHeader('Strict-Transport-Security', 'max-age=15552000');
    try {
      checkHost(req);
      const target = URL.canParse(req.url, 'http://x') ? new URL(req.url, 'http://x') : null;
      if (!target) throw badRequest('Địa chỉ yêu cầu không hợp lệ.');
      const { pathname } = target;
      if (pathname.startsWith('/api/')) { await handleApi(req, res, pathname); return; }
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new ApiError(405, 'METHOD_NOT_ALLOWED', 'Phương thức này không được hỗ trợ.');
      // Chỉ phục vụ đúng các đường dẫn này; mã nguồn, học liệu có đáp án và cơ sở dữ liệu không bao giờ được gửi ra.
      if (pathname === '/' || pathname === '/index.html') return send(res, 200, 'text/html; charset=utf-8', getPage());
      if (pathname === '/assets/app.js' || pathname === '/assets/app.css') {
        res.setHeader('Cache-Control', 'no-cache');
        const js = pathname.endsWith('.js');
        return send(res, 200, js ? 'text/javascript; charset=utf-8' : 'text/css; charset=utf-8', js ? assets.js : assets.css);
      }
      throw notFound();
    } catch (e) {
      if (res.headersSent) { res.destroy(); return; }
      if (req.destroyed && e.code === 'ECONNRESET') return; // người dùng đóng trang khi đang gửi
      const known = e instanceof ApiError;
      if (!known) console.error('[máy chủ] lỗi nội bộ:', req.method, req.url.split('?')[0], e);
      if (e.status === 429) res.setHeader('Retry-After', String(e.extra.retryAfter));
      if (e.status === 413) res.setHeader('Connection', 'close');
      const err = known ? { code: e.code, message: e.message, ...e.extra } : { code: 'INTERNAL', message: 'Máy chủ gặp lỗi. Hãy thử lại sau.' };
      send(res, known ? e.status : 500, 'application/json; charset=utf-8', JSON.stringify({ error: err }));
    }
  }

  const server = http.createServer(handle);
  server.requestTimeout = 30_000;
  server.headersTimeout = 15_000;
  return server;
}
