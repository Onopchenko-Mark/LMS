// * Also this is not a controller, it's a utility function, should be in a utils folder

// session.js
export default async function getSessionConfig() {
  const session = await import("express-session");

  // * No longer a need for MongoStore import as dbConfig.js is handling the connection
  // const { default: MongoStore } = await import("connect-mongo"); // Destructure default export

  // const mongoStore = new MongoStore({
  //   // Use the constructor directly
  //   mongoUrl: process.env.MONGO_URI,
  //   collectionName: "sessions",
  // });

  const sessionConfig = session.default({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    // store: mongoStore, // Use the instantiated MongoStore
    cookie: { secure: false, httpOnly: true, maxAge: 1000 * 60 * 60 * 24 },
  });

  return sessionConfig;
}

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
