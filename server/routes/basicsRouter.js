import { Router } from 'express';

const router = Router();
//TODO: improve the data structure format, connect to the database db
router.post("/signup/", async function (req, res, next) {
    const username = req.body.username;
    const password = req.body.password;
    // check if user already exists in the database
    try {
        let collection = db.collection("users");
        let user = await collection.aggregate([
            { $match: { username: username } }
        ]).toArray();
        if (user.length != 0) {
            return res.status(409).end("username " + username + " already exists");
        }
    } catch (error) {
        res.status(500).end(error.message);
    }
    // create user
    try {
        genSalt(10, async function (err, salt) {
            hash(password, salt, async function (err, hash) {
                // insert new user into the database
                let user = {};
                user.username = username;
                user.password = hash;
                await db.collection("users").insertOne(user);
                return res.json(username);
            });
        });
    } catch (error) {
        res.status(500).end(error.message);
    }
});

router.post("/signin/", async function (req, res, next) {
    const username = req.body.username;
    const password = req.body.password;
    try {
        let collection = db.collection("users");
        let user = await collection.aggregate([
            { $match: { username: username } }
        ]).toArray();
        if (user.length == 0) {
            return res.status(401).end("username does not exist");
        }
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
