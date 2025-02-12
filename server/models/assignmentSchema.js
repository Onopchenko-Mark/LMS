// server/models/assignmentSchema.js
import mongoose from "mongoose";
const { Schema } = mongoose;

const assignmentSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String },
  dueDate: { type: Date },
  course: {
    // Add this to associate the Assignment with the course (pass object_id)
    type: Schema.Types.ObjectId,
    ref: "Course",
    required: true,
  },

  grade: { type: Number },
  files: { type: String }, // FIGURE OUT LATER

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

assignmentSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

export const AssignmentModel = mongoose.model("Assignment", assignmentSchema);
