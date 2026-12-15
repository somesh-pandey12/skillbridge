require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const passport = require('passport');
const session = require('express-session');
const connectDB = require('./config/db');
for (const name of [
  'MONGO_URI',
  'AI_SERVICE_URL',
  'CLIENT_URL',
  'JWT_SECRET',
  'AI_SERVICE_KEY',
]) {
  if (!process.env[name]) throw Error('Missing ' + name);
}
if (
  process.env.JWT_SECRET.length < 32 ||
  process.env.AI_SERVICE_KEY.length < 32
)
  throw Error('Use secrets of at least 32 characters');
const { generalLimiter } = require('./middleware/rateLimiter');

const app = express();

process.env.CLIENT_URL = new URL(process.env.CLIENT_URL).origin;
const clientPromise = connectDB();
const { MongoStore } = require('connect-mongo');

app.set('trust proxy', 1);

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);
app.use(helmet());
app.use(express.json());
app.use(
  session({
    name: 'sb.oauth',
    store: MongoStore.create({
      clientPromise,
      collectionName: 'oauth_sessions',
      ttl: 600,
    }),
    secret: process.env.JWT_SECRET,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 600000,
    },
    resave: false,
    saveUninitialized: false,
  }),
);
app.use(passport.initialize());
app.use('/api', generalLimiter);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/resume', require('./routes/resume'));
app.use('/api/jobs', require('./routes/jobs'));
app.use('/api/chat', require('./routes/chat'));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 5000;
app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE')
    return res.status(413).json({ message: 'Maximum file size is 5 MB.' });
  res.status(400).json({
    message:
      err.message === 'Choose a PDF, PNG or JPG'
        ? err.message
        : 'Invalid request.',
  });
});
clientPromise.then(() =>
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  }),
);
