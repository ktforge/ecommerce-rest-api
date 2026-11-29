// put this in front of any route that needs a logged in user
function requireLogin(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ error: "Please log in first" });
}

module.exports = requireLogin;
