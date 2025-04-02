import { Router } from "express";
import passport from "passport";

const router = Router();

router.get("/google", passport.authenticate("google"), (req, res) =>
  res.sendStatus(200)
);

router.get("/google/callback", passport.authenticate("google"), (req, res) => {
  res.redirect(`${process.env.FRONTEND_URL}/`);
});

router.get("/status", function (req, res) {
  if (req.session.user) {
    return res.json({ authenticated: true });
  }
  return res.json({ authenticated: false });
});

// check if user is logged in or not
function isAuthenticated(req, res, next) {
  if (!req.session.user)
    return res.status(401).json({ message: "Unauthorized: Please sign in." });
  next();
}

export default router;
