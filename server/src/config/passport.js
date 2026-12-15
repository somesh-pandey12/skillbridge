const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');
const { callback } = require('./google');

async function googleUser(accessToken, refreshToken, profile, done) {
  try {
    const address = profile.emails?.find(
      (item) => item.verified === true && item.value,
    );
    if (!address || !profile.id)
      return done(null, false, { code: 'unverified' });
    const email = address.value.trim().toLowerCase();
    const user = await User.findOne({ googleId: profile.id });
    if (user) return done(null, user);
    if (await User.exists({ email }).collation({ locale: 'en', strength: 2 }))
      return done(null, false, { code: 'email_exists' });
    const created = await User.create({
      googleId: profile.id,
      email,
      name: profile.displayName || email.split('@')[0],
      avatar: profile.photos?.[0]?.value,
    });
    return done(null, created);
  } catch (err) {
    if (err.code === 11000) return done(null, false, { code: 'email_exists' });
    return done(err);
  }
}
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID.trim(),
      clientSecret: process.env.GOOGLE_CLIENT_SECRET.trim(),
      callbackURL: callback,
      state: true,
    },
    googleUser,
  ),
);
