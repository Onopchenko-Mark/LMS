import { Router } from "express";
import { UserModel } from "./db/schemas.js";

const router = Router();
router.post("/signup/", async function (req, res, next) {
    try {
        const username = req.body.username;
        const password = req.body.password;
        // check if user already exists in the database
        if (await UserModel.findOne({ username: username })) return res.status(409).end("username " + username + " already exists");
        // create user
        genSalt(10, async function (err, salt) {
            hash(password, salt, async function (err, hash) {
                // insert new user into the database
                let user = {};
                user.username = username;
                user.password = hash;
                await UserModel.create({ username: username, hash: hash, email: email });
                return res.json(username);
            });
        });
    } catch (error) {
        res.status(500).end(error.message);
    }
});

router.post("/signin/", async function (req, res, next) {
    try {
        const username = req.body.username;
        const password = req.body.password;
        //check if user exists
        if (!await UserModel.findOne({ username: username })) return res.status(401).end("username does not exist");
        compare(password, user[0].password, function (err, valid) {
            if (err) return res.status(500).end(err);
            if (!valid) return res.status(401).end("incorrect password");
            // start a session
            req.session.username = username;
            return res.json(username);
        });
    } catch (error) {
        res.status(500).end(error.message);
    }
});

router.get("/signout", function (req, res, next) {
    req.session.destroy();
    res.status(200).json({ message: "Successfully signed out." });
});

export default router;
