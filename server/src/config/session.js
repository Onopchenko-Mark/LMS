import session from "express-session";

// Sessions still live in the default memory store; step 3 moves them to Mongo.
export const createSessionMiddleware = () =>
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, httpOnly: true, maxAge: 1000 * 60 * 60 * 24 },
  });

export const createSession = (req, user) => {
  req.session.user = {
    _id: user._id.toString(), // Store the _id as a string (important!)
    username: user.username,
    email: user.email,
    courses: user.courses,
    about: user.about,
    profilePicture: user.profilePicture,
  };
};
