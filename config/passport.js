const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const bcrypt = require("bcryptjs");
const db = require("../db");

// runs on POST /login: find the user, then check the password against the hash
passport.use(
  new LocalStrategy(async (username, password, done) => {
    try {
      const { rows } = await db.query(
        "SELECT * FROM users WHERE username = $1",
        [username],
      );
      const user = rows[0];
      if (!user) return done(null, false);

      const match = await bcrypt.compare(password, user.password_hash);
      if (!match) return done(null, false);

      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }),
);

// only the user id gets stored in the session
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// on later requests, turn that id back into a user, without the hash
passport.deserializeUser(async (id, done) => {
  try {
    const { rows } = await db.query(
      "SELECT id, username, email, first_name, last_name, created_at FROM users WHERE id = $1",
      [id],
    );
    done(null, rows[0] || false);
  } catch (err) {
    done(err);
  }
});

module.exports = passport;
