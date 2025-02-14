import { Router } from "express";
import { UserModel } from "../models/userSchema.js";
import bcrypt from "bcrypt";

const router = Router();
router.post("/signup/", async function (req, res, next) {
  try {
    const { username, password, role } = req.body;
    // error handling
    if (!username || !password || !role) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const existingUser = await UserModel.findOne({ username, role }); // Check BOTH username AND role

    if (existingUser) {
      return res
        .status(409)
        .json({ message: "User with that username already exists" });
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
    console.error(error);
    res.status(500).json({ message: error.message });
  }
});

router.post("/signin", async (req, res) => {
  try {
    const { username, password, role } = req.body;

    const user = await UserModel.findOne({ username, role });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const validPassword = await bcrypt.compare(password, user.hash);

    if (!validPassword) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Success, start session
    req.session.user = {
      _id: user._id.toString(), // Store the _id as a string (important!)
      username: user.username,
      role: user.role,
      courses: user.courses,
    };
    console.log(req.session.user);

    return res.json({ username: user.username, role: user.role }); // Send back username and role
  } catch (error) {
    console.error("Error during signin:", error); // More specific error message
    res.status(500).json({ message: error.message });
  }
});

router.get("/signout", (req, res) => {
  req.session.destroy((err) => {
    // handling
    if (err) {
      console.error("Error during signout:", err);
      return res.status(500).json({ message: "Error signing out" });
    }
    res.status(200).json({ message: "Successfully signed out." });
  });
});

router.get("/session", (req, res) => {
  if (req.session.user) {
    res.json({ user: req.session.user }); // Send user info if session exists
  } else {
    res.json({ message: "No session found" }); // Indicate no session
  }
});

export default router;
