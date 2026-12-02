import mongoose from "mongoose";
const { Schema } = mongoose;
import { GradeModel } from "./gradeSchema.js"; // Ensure Grade schema is registered, otherwise error

const assignmentSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String },
  dueDate: { type: Date, default: null },
  course: {
    // Add this to associate the Assignment with the course (pass object_id)
    type: Schema.Types.ObjectId,
    ref: "Course",
    required: true,
  },

  total: { type: Number, required: true },
  weight: { type: Number, max: 100, min: 0, default: 0 },
  released: { type: Boolean, default: false }, // students see marks and feedback only once released
  files: [
    {
      type: Schema.Types.ObjectId,
      ref: "File",
    },
  ],
  grades: [
    {
      type: Schema.Types.ObjectId,
      ref: "Grade",
    },
  ],

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

assignmentSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

// One title per course; the controller's pre-check gives the message, this closes the race.
assignmentSchema.index({ course: 1, title: 1 }, { unique: true });

export const AssignmentModel = mongoose.model("Assignment", assignmentSchema);
