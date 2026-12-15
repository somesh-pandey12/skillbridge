const router = require('express').Router();
const passport = require('passport');
const auth = require('../middleware/auth');
const authController = require('../controllers/authController');
const { authLimiter } = require('../middleware/rateLimiter');

if (
  process.env.GOOGLE_CLIENT_ID &&
  process.env.GOOGLE_CLIENT_SECRET &&
  process.env.GOOGLE_CALLBACK_URL
) {
  require('../config/passport');
  router.get(
    '/google',
    passport.authenticate('google', { scope: ['profile', 'email'] }),
  );

  router.get(
    '/google/callback',
    passport.authenticate('google', {
      session: false,
      failureRedirect: `${process.env.CLIENT_URL}/?error=auth_failed`,
    }),
    authController.googleCallback,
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
    return res
      .status(400)
      .json({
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
