import { Router } from "express";
import { UserModel } from "../db/userSchema.js";
import bcrypt from "bcrypt";

const router = Router();
router.post("/signup/", async function (req, res, next) {
  try {
    const { username, password, role } = req.body;
    // error handling
    if (!username || !password || !role) {
      return res.status(400).send("Missing required fields");
    }

    const existingUser = await UserModel.findOne({
      $or: [{ username }, { role }],
    }); // Check both
    if (existingUser) {
      if (existingUser.username === username && existingUser.role === role) {
        return res
          .status(409)
          .send(`Username ${username} with role ${role} already exists`);
      }
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const newUser = new UserModel({
      username,
      hash: hashedPassword,
      role,
    });
    await newUser.save();

    return res.status(201).json({ username, role }); // 201 Created status code
  } catch (error) {
    console.error(error); // Log the error
    res.status(500).send(error.message); // Send a generic error message
  }
});

router.post("/signin", async (req, res) => {
  try {
    const { username, password, role } = req.body;

    const user = await UserModel.findOne({ username, role });
    if (!user) {
      return res.status(401).send("Invalid credentials");
    }

    const validPassword = await bcrypt.compare(password, user.hash);

    if (!validPassword) {
      return res.status(401).send("Invalid credentials");
    }

    // Success, start session
    req.session.user = {
      // Store user object for more info in session
      username: user.username,
      role: user.role,
    };

    return res.json({ username: user.username, role: user.role }); // Send back username and role
  } catch (error) {
    console.error("Error during signin:", error); // More specific error message
    res.status(500).send(error.message);
  }
});

router.get("/signout", (req, res) => {
  req.session.destroy((err) => {
    // handling
    if (err) {
      console.error("Error during signout:", err);
      return res.status(500).send("Error signing out");
    }
    res.status(200).json({ message: "Successfully signed out." });
  });
});

export default router;
