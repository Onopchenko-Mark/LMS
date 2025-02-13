// session.js
async function getSessionConfig() {
  const session = await import("express-session");
  const { default: MongoStore } = await import("connect-mongo"); // Destructure default export

  const mongoStore = new MongoStore({
    // Use the constructor directly
    mongoUrl: process.env.MONGO_URL,
    collectionName: "sessions",
  });

  const sessionConfig = session.default({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: mongoStore, // Use the instantiated MongoStore
    cookie: { secure: false, httpOnly: true, maxAge: 1000 * 60 * 60 * 24 },
  });

  return sessionConfig;
}

export default getSessionConfig;
