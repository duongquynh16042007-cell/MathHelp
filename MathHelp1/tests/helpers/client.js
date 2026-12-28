'use strict';
const request = require('supertest');

let counter = 0;
const uniqueEmail = (prefix = 'hocvien') => `${prefix}${Date.now().toString(36)}${counter++}@example.edu.vn`;

/** Giả lập một trình duyệt: giữ cookie riêng và tự gửi token CSRF. */
class Client {
  constructor(app) {
    this.agent = request.agent(app);
    this.csrf = '';
  }

  async session() {
    const res = await this.agent.get('/api/v1/auth/session').expect(200);
    this.csrf = res.body.csrfToken;
    return res.body.user;
  }

  get(path) {
    return this.agent.get('/api/v1' + path);
  }

  send(method, path, body) {
    const req = this.agent[method]('/api/v1' + path).set('X-CSRF-Token', this.csrf);
    return body === undefined ? req : req.send(body);
  }

  async register(extra = {}) {
    await this.session();
    const body = { fullName: 'Học Viên Thử', email: uniqueEmail(), password: 'matkhau123', ...extra };
    const res = await this.send('post', '/auth/register', body);
    if (res.status === 201) this.csrf = res.body.csrfToken;
    return Object.assign(res, { sent: body });
  }

  async login(identifier, password, remember = false) {
    await this.session();
    const res = await this.send('post', '/auth/login', { identifier, password, remember });
    if (res.status === 200) this.csrf = res.body.csrfToken;
    return res;
  }
}

module.exports = { Client, uniqueEmail };
