import mongoose from "mongoose";
const { Schema } = mongoose;
//https://mongoosejs.com/docs/models.html
const userSchema = new Schema({
  username: { type: String, required: true },
  email: { type: String, required: true },
  hash: { type: String, required: true }, //hashed password
  //role: { type: String, required: true },
  profilePicture: {
    type: String,
    default: "defaultAvatar.png",
    required: false,
  },
  about_me: { type: String, default: "Hello!", required: true },
  register_date: { type: Date, default: Date.now, required: true },
  courses: [{ type: Schema.Types.ObjectId, ref: "Course" }],
});

export const UserModel = mongoose.model("User", userSchema);
