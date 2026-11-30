import { Router } from "express";
import { UserModel } from "../models/userSchema.js";
import bcrypt from "bcrypt";
import multer from "multer";
import { requireAuth } from "../src/middleware/auth.js";

const upload = multer({ dest: "images/profiles" }); // Files will be saved in 'images/profiles' with random names
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createSession, SESSION_COOKIE } from "../src/config/session.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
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
      if (
        typeof email !== "string" ||
        !email.includes("@") ||
        !/\.[^.]+$/.test(email.split("@")[1])
      ) {
        // Basic email validation
        return res.status(400).json({ message: "Invalid email format." });
      }
    }

    const existingUser = await UserModel.findOne({ email: email }); // if email exists

    if (existingUser) {
      return res
        .status(409)
        .json({ message: "User with that email/username already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new UserModel({
      username,
      email,
      hash: hashedPassword,
    });
    await newUser.save();

    await createSession(req, newUser); // Create a session

    return res.status(201).json({ username }); // 201 Created status code
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
});

router.post("/signin", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await UserModel.findOne({ email }).select("+hash");
    if (!user || !password) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!(await bcrypt.compare(password, user.hash))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    await createSession(req, user); // Create a session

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
    res.clearCookie(SESSION_COOKIE);
    res.status(200).json({ message: "Successfully signed out." });
  });
});

// Grab user information through session
router.get("/session", async (req, res) => {
  try {
    const user = await UserModel.findById(req.session.user._id);

    let profilePicture = null;
    if (user && user.profilePicture) {
      const profilePicturePath = path.join(
        __dirname,
        "..",
        "images/profiles",
        user.profilePicture
      );
      if (fs.existsSync(profilePicturePath)) {
        const fileBuffer = fs.readFileSync(profilePicturePath);
        profilePicture = `data:image/jpeg;base64,${fileBuffer.toString(
          "base64"
        )}`;
      }
    }

    res.json({
      user: {
        _id: user._id.toString(),
        username: user.username,
        email: user.email,
        about: user.about,
        profilePicture: profilePicture, // Send base64-encoded profile picture
      },
    });
  } catch (error) {
    res.status(401).json({ error: "User in not authenticated" });
  }
});

// Update user profile
router.patch("/users/me", upload.single("profilePicture"), async (req, res) => {
  try {
    const { name, email, about, password } = req.body;

    // Find the user by ID from the session
    const user = await UserModel.findById(req.session.user._id);

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    // Update user profile data
    if (email) {
      if (
        typeof email !== "string" ||
        !email.includes("@") ||
        !/\.[^.]+$/.test(email.split("@")[1])
      ) {
        return res.status(400).json({ message: "Invalid email format." });
      }

      let existingUser = await UserModel.findOne({ email: email }); // if email exists
      if (existingUser) {
        return res
          .status(409)
          .json({ message: "User with that email/username already exists" });
      }
      user.email = email;
    }
    if (name) {
      let existingUser = await UserModel.findOne({ username: name }); // if username exists
      if (existingUser) {
        return res
          .status(409)
          .json({ message: "User with that email/username already exists" });
      }
      user.username = name;
    }
    if (about) user.about = about;

    // If a new profile picture is uploaded, update it
    if (req.file) {
      const oldProfilePicturePathFromDB = user.profilePicture; // Get the current path from DB
      // Construct the full file system path to the *old* profile picture
      const oldProfilePicturePath = path.join(
        __dirname,
        "..",
        "images/profiles",
        oldProfilePicturePathFromDB
      );

      // Remove the old profile picture file if it exists, do not delete default image
      if (
        oldProfilePicturePathFromDB &&
        oldProfilePicturePathFromDB !== "defaultAvatar.png"
      ) {
        // Added check for default avatar
        if (fs.existsSync(oldProfilePicturePath)) {
          try {
            fs.unlinkSync(oldProfilePicturePath);
            console.log(
              `Deleted old profile picture: ${oldProfilePicturePath}`
            ); // Optional logging
          } catch (unlinkError) {
            console.error(
              `Error deleting old profile picture: ${oldProfilePicturePath}`,
              unlinkError
            );
          }
        }
      }
      user.profilePicture = req.file.filename;
    }

    // If password is provided, hash it and update
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      user.hash = hashedPassword;
    }

    await user.save();
    res.status(200).json({ message: "Profile updated successfully!" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Failed to update profile." });
  }
});

// CODE EDITOR features
// Apply the authentication middleware to the save-code route
router.post("/save-code", requireAuth(), async (req, res) => {
  try {
    const { language, code } = req.body;
    const userId = req.session.user._id;

    if (!language || !code) {
      return res
        .status(400)
        .json({ message: "Language and code are required." });
    }

    const updatedUser = await UserModel.findOneAndUpdate(
      { _id: userId },
      { savedCode: code, savedLanguage: language },
      { new: true }
    );

    if (updatedUser) {
      res.json({
        message: `Code for ${language} saved successfully for user ${userId}`,
      });
    } else {
      res.status(404).json({ error: "User not found." });
    }
  } catch (error) {
    console.error("Error saving code to user model:", error);
    res.status(500).json({ message: "Failed to save code." });
  }
});

// API endpoint to retrieve saved code for a user
router.get("/saved-code", requireAuth(), async (req, res) => {
  try {
    const userId = req.session.user._id;

    const user = await UserModel.findById(userId).select("+savedCode");

    if (user) {
      res.json({
        savedCode: user.savedCode,
        savedLanguage: user.savedLanguage,
      });
    } else {
      res.status(404).json({ message: "User not found." });
    }
  } catch (error) {
    console.error("Error retrieving saved code:", error);
    res.status(500).json({ message: "Failed to retrieve saved code." });
  }
});

export default router;
