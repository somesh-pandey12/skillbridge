const router = require('express').Router();
const passport = require('passport');
const auth = require('../middleware/auth');
const authController = require('../controllers/authController');
const { authLimiter } = require('../middleware/rateLimiter');

const google = require('../config/google');
const redirectError = (res, code) =>
  res.redirect(process.env.CLIENT_URL + '/?error=' + code);
router.get('/providers', (req, res) =>
  res
    .set('Cache-Control', 'no-store')
    .json({ google: google.enabled, callback: google.callback || null }),
);
if (google.enabled) {
  require('../config/passport');
  const start = passport.authenticate('google', {
    scope: ['profile', 'email'],
    prompt: 'select_account',
    session: false,
  });

  function fail(res, reason) {
    console.warn('Google OAuth:', reason);
    return redirectError(res, reason);
  }

  router.get('/google', authLimiter, (req, res, next) => {
    const target = new URL(google.callback);
    if (req.get('host') !== target.host || req.protocol !== target.protocol.slice(0, -1)) {
      return fail(res, 'oauth_host');
    }
    res.set('Cache-Control', 'no-store');
    return start(req, res, next);
  });

  router.get('/google/callback', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.query.error) {
      return fail(res, req.query.error === 'access_denied' ? 'oauth_denied' : 'oauth_provider');
    }
    if (!req.query.code || !req.query.state) return fail(res, 'oauth_incomplete');
    passport.authenticate('google', { session: false }, (err, user, info, status) => {
      if (err) {
        const code = err.code || err.oauthError?.code;
        if (['invalid_client', 'invalid_grant', 'redirect_uri_mismatch'].includes(code)) {
          return fail(res, code);
        }
        if (/Mongo|Mongoose|ValidationError/.test(err.name)) return fail(res, 'oauth_database');
        return fail(res, err.name === 'TokenError' ? 'oauth_token' : 'oauth_provider');
      }
      if (!user) {
        if (status === 403) return fail(res, 'oauth_session');
        return fail(res, ['unverified', 'email_exists'].includes(info?.code) ? info.code : 'oauth_provider');
      }
      req.user = user;
      return authController.googleCallback(req, res);
    })(req, res, next);
  });
} else {
  router.get(['/google', '/google/callback'], (req, res) =>
    redirectError(res, 'google_disabled'),
  );
}
function validate(req, res, next) {
  const { email, password, name } = req.body || {};
  if (
    typeof email !== 'string' ||
    email.length > 254 ||
    !/^\S+@\S+\.\S+$/.test(email.trim()) ||
    typeof password !== 'string' ||
    !password
  )
    return res
      .status(400)
      .json({ message: 'Enter a valid email and password.' });
  if (
    req.path === '/register' &&
    (typeof name !== 'string' ||
      !name.trim() ||
      name.length > 80 ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72)
  )
    return res.status(400).json({
      message:
        'Enter your name and a password of 8 characters or more (max 72 bytes).',
    });
  req.body.email = email.trim().toLowerCase();
  next();
}
router.post('/register', authLimiter, validate, authController.register);
router.post('/login', authLimiter, validate, authController.login);
router.get('/me', auth, authController.getMe);

module.exports = router;
