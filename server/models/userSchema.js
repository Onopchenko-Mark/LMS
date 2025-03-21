import mongoose from "mongoose";
const { Schema } = mongoose;
//https://mongoosejs.com/docs/models.html
const userSchema = new Schema({
  username: { type: String, required: true },
  email: { type: String, required: true },
  hash: { type: String, required: true }, //hashed password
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
  },
  savedLanguage: {
    // Optionally, store the language associated with the code
    type: String,
    default: "python", // Default language
    required: false,
  },
});

export const UserModel = mongoose.model("User", userSchema);
