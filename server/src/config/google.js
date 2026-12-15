const env = process.env;
const callback =
  env.GOOGLE_CALLBACK_URL?.trim() ||
  (env.RENDER_EXTERNAL_URL
    ? env.RENDER_EXTERNAL_URL.replace(/\/+$/, '') + '/api/auth/google/callback'
    : '');
function validCallback(value) {
  try {
    const url = new URL(value);
    return (
      url.pathname === '/api/auth/google/callback' &&
      !url.search &&
      !url.hash &&
      !url.username &&
      !url.password &&
      (url.protocol === 'https:' ||
        (env.NODE_ENV !== 'production' &&
          url.protocol === 'http:' &&
          url.hostname === 'localhost'))
    );
  } catch {
    return false;
  }
}
const enabled = Boolean(
  env.GOOGLE_CLIENT_ID?.trim() &&
  env.GOOGLE_CLIENT_SECRET?.trim() &&
  validCallback(callback),
);
module.exports = { enabled, callback };
