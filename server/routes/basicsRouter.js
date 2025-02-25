import { Router } from "express";
import { UserModel } from "../models/userSchema.js";
import bcrypt from "bcrypt";

const router = Router();
router.post("/signup/", async function (req, res, next) {
  try {
    const { username, email, password } = req.body;
    // error handling
    if (!username || !email || !password) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    //check if valid email
    if (email) {
      if (typeof email !== "string" || !email.includes("@")) {
        // Basic email validation
        return res.status(400).json({ message: "Invalid email format." });
      }
    }

    const existingUser = await UserModel.findOne({ email }); // Check BOTH email

    if (existingUser) {
      return res
        .status(409)
        .json({ message: "User with that email/username already exists" });
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const newUser = new UserModel({
      username,
      email,
      hash: hashedPassword,
    });
    await newUser.save();

    return res.status(201).json({ username }); // 201 Created status code
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
});

router.post("/signin", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await UserModel.findOne({ email });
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
      email: user.email,
      courses: user.courses,
    };
    console.log(req.session.user);

    return res.json({
      username: user.username,
      email: user.email,
    }); // Send back username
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

router.patch("/users/me", async function (req, res, next) {
  try {
    // Authentication: Check if user is logged in (session exists)
    if (!req.session.user) {
      return res.status(401).json({
        message: "Unauthorized: Please sign in to update your profile.",
      });
    }

    const userId = req.session.user._id; // Get user ID from session

    // Extract and validate data from request body
    const { name, email, about, password } = req.body; // Get fields from request body
    const updates = {}; // Object to hold updates to apply

    //  Validation and Sanitization
    if (name) {
      if (typeof name !== "string" || name.trim() === "") {
        return res
          .status(400)
          .json({ message: "Name must be a non-empty string." });
      }
      updates.username = name; // Assuming 'username' field in your model is for name
    }

    if (email) {
      const existingUserWithEmail = await UserModel.findOne({ email });
      if (existingUserWithEmail) {
        return res.status(409).json({
          message: "Email is either already in use or taken by another user.",
        });
      }
      if (
        typeof email !== "string" ||
        !email.includes("@") ||
        existingUserWithEmail
      ) {
        // Basic email validation
        return res.status(400).json({ message: "Invalid email format." });
      }
      updates.email = email;
    }
    if (about) {
      if (typeof about !== "string") {
        // Just check it's a string
        return res.status(400).json({ message: "About should be text." });
      }
      updates.about_me = about; // Assuming 'about' field exists in your model
    }
    if (password) {
      if (typeof password !== "string") {
        return res.status(400).json({ message: "Password error" });
      }
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds); // Hash new password
      updates.hash = hashedPassword;
    }

    // If no updates are provided, just return success (no changes made)
    if (Object.keys(updates).length === 0) {
      return res
        .status(200)
        .json({ message: "Profile updated successfully (no changes made)." });
    }

    // Find and Update User in Database
    const user = await UserModel.findByIdAndUpdate(
      userId,
      { $set: updates }, // Use $set to update only provided fields
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found." }); // Should not happen if session is valid, but handle just in case
    }

    // Update Session data
    req.session.user.username = user.username; // Update username in session
    req.session.user.email = user.email; // Update email in session
    req.session.user.about = user.about_me;

    // response
    return res.status(200).json({
      message: "Profile updated successfully!",
      user: {
        username: user.username,
        email: user.email,
        about: user.about,
        courses: user.courses,
      },
    });
  } catch (error) {
    console.error("Error updating profile:", error);
    res.status(500).json({ message: error.message }); // Or a more generic error message for security in production
  }
});

export default router;
