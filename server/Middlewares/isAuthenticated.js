// Authentications check before allowing access to other endpoints
function isAuthenticated(req, res, next) {
  if (!req.session.user)
    return res.status(401).json({ error: "Access denied" });
  next();
}

export default isAuthenticated;
