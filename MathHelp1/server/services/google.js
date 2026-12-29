'use strict';
// Đăng nhập Google theo OpenID Connect, kiểu "authorization code": trình duyệt chỉ mang một mã dùng một lần,
// còn máy chủ tự đổi mã đó lấy thông tin người dùng nên client secret không bao giờ ra tới trình duyệt.
const TIMEOUT_MS = 10000;
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

const redirectUri = (config) => config.publicUrl + '/api/v1/auth/google/callback';

function authorizationUrl(config, { state, nonce }) {
  return config.google.authUrl + '?' + new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: redirectUri(config),
    response_type: 'code',
    scope: 'openid email profile',
    prompt: 'select_account',
    state,
    nonce
  });
}

/** Đổi mã lấy ID token rồi trả về { sub, email, name }. Ném lỗi nếu có bất kỳ điểm nào không khớp. */
async function fetchProfile(config, { code, nonce }) {
  const response = await fetch(config.google.tokenUrl, {
    method: 'POST',
    body: new URLSearchParams({
      code,
      client_id: config.google.clientId,
      client_secret: config.google.clientSecret,
      redirect_uri: redirectUri(config),
      grant_type: 'authorization_code'
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  const data = await response.json();
  if (!response.ok) throw new Error('Google từ chối đổi mã: ' + data.error);
  // ID token nhận thẳng từ máy chủ Google qua HTTPS nên không cần kiểm tra lại chữ ký (OpenID Connect Core 3.1.3.7).
  const claims = JSON.parse(Buffer.from(String(data.id_token).split('.')[1] ?? '', 'base64url').toString('utf8'));
  const valid = ISSUERS.includes(claims.iss)
    && claims.aud === config.google.clientId
    && claims.exp * 1000 > Date.now()
    && claims.nonce === nonce
    && typeof claims.sub === 'string' && claims.sub.length > 0
    && typeof claims.email === 'string' && claims.email_verified === true;
  if (!valid) throw new Error('ID token của Google không hợp lệ.');
  return { sub: claims.sub, email: claims.email, name: claims.name };
}

module.exports = { authorizationUrl, fetchProfile };
