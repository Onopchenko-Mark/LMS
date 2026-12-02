import mongoose from "mongoose";
const { Schema } = mongoose;
//https://mongoosejs.com/docs/models.html
const userSchema = new Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true },
  hash: { type: String, select: false }, // bcrypt hash; opt in with +hash; absent for Google-only users
  googleId: { type: String, unique: true, sparse: true },
  profilePicture: {
    type: String,
    default: "defaultAvatar.png",
    required: false,
  },
  about: { type: String, default: "Hello!", required: true },
  register_date: { type: Date, default: Date.now, required: true },
  savedCode: {
    // New field to store the code
    type: String,
    default: "", // Default value if no code is saved
    required: false,
    select: false, // opt in with +savedCode
  },
  demo: Boolean, // a shared demo account (scripts/demo.js): reset nightly, cannot change its sign-in details
  savedLanguage: {
    // Optionally, store the language associated with the code
    type: String,
    default: "python", // Default language
    required: false,
  },
});
// Backstop: a user never serializes its hash, even when a query opts in with +hash.
userSchema.set("toJSON", { transform: (doc, { hash, googleId, __v, ...rest }) => rest });

// Named populate selects: never populate a whole user. Emails only for course staff.
export const USER_PUBLIC = "username profilePicture";
export const USER_STAFF = "username email";

export const UserModel = mongoose.model("User", userSchema);
