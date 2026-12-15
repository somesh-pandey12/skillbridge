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
  router.get(
    '/google',
    authLimiter,
    passport.authenticate('google', {
      scope: ['profile', 'email'],
      prompt: 'select_account',
      session: false,
    }),
  );
  router.get('/google/callback', (req, res, next) => {
    if (req.query.error || !req.query.code || !req.query.state)
      return redirectError(res, 'auth_failed');
    passport.authenticate('google', { session: false }, (err, user, info) => {
      if (err || !user)
        return redirectError(
          res,
          ['unverified', 'email_exists'].includes(info?.code)
            ? info.code
            : 'auth_failed',
        );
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
