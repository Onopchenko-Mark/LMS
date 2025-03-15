import mongoose from "mongoose";
const { Schema } = mongoose;

const announcementSchema = new Schema({
  title: { type: String, required: true },
  postedBy: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  content: { type: String },

  course: {
    type: Schema.Types.ObjectId,
    ref: "Course",
    required: true,
  },

  files: { type: String }, // FIGURE OUT LATER

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

announcementSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

export const AnnouncementModel = mongoose.model("Announcement", announcementSchema);
