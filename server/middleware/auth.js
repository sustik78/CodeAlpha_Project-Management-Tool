/**
 * Authentication Middleware
 * Ensures the request is authenticated via session before proceeding.
 */
function requireAuth(req, res, next) {
  if (req.session && req.session.user) {
    // Session exists and contains user information, proceed to the route handler
    next();
  } else {
    // No session or not logged in, return unauthorized response
    res.status(401).json({ error: 'Unauthorized. Please log in.' });
  }
}

module.exports = {
  requireAuth
};
