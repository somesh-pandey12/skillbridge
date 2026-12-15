const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

exports.googleCallback = (req, res) => {
  const token = signToken(req.user._id);
  res.redirect(`${process.env.CLIENT_URL}/auth/callback#token=${token}`);
};

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: 'Name, email and password are required.' });
    }

    const exists = await User.findOne({ email }).collation({
      locale: 'en',
      strength: 2,
    });
    if (exists)
      return res.status(400).json({ message: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      password: hashed,
      googleId: 'local_' + require('node:crypto').randomUUID(),
    });

    const token = signToken(user._id);
    res.json({ token, user: { name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({
      message:
        err.code === 11000
          ? 'Email already registered'
          : 'Authentication failed',
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).collation({
      locale: 'en',
      strength: 2,
    });

    if (!user || !user.password)
      return res
        .status(400)
        .json({
          message:
            'Check your email and password. If you registered with Google, use Continue with Google.',
        });

    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res
        .status(400)
        .json({
          message:
            'Check your email and password. If you registered with Google, use Continue with Google.',
        });

    const token = signToken(user._id);
    res.json({ token, user: { name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({
      message:
        err.code === 11000
          ? 'Email already registered'
          : 'Authentication failed',
    });
  }
};
exports.getMe = (req, res) => {
  res.json(req.user);
};
