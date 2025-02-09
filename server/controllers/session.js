import session from "express-session";
import dotenv from "dotenv";

dotenv.config();

//session config
export const sessionMiddleware = session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: true,
    cookie: {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        maxAge: 60 * 60 * 24 * 14, // 2 weeks
    }
})

// wrap express middleware to work with Socket.io
export const socketWrapper = (expressMiddleware) => (socket, next) => 
    expressMiddleware(socket.request, {}, next);
