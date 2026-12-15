const test = require('node:test');
const assert = require('node:assert/strict');
const base = process.env.TEST_API;
test('Google redirects and state validation', { skip: !base }, async () => {
  const get = (path) => fetch(base + path, { redirect: 'manual' });
  const config = await (await get('/auth/providers')).json();
  assert.equal(config.google, true);
  const start = await get('/auth/google');
  const url = new URL(start.headers.get('location'));
  assert.equal(url.hostname, 'accounts.google.com');
  assert.equal(url.searchParams.get('redirect_uri'), config.callback);
  assert.ok(url.searchParams.get('state'));
  assert.match(start.headers.get('set-cookie'), /HttpOnly/);
  const invalid = await get('/auth/google/callback?code=sample&state=bad');
  assert.match(invalid.headers.get('location'), /oauth_session/);
});
