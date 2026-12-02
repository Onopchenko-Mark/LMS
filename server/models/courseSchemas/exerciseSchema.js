import mongoose from "mongoose";
const { Schema } = mongoose;

const exerciseSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String, trim: true },
  course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
  language: {
    type: String,
    enum: ["python", "javascript", "java"],
    required: true,
  },
  starterCode: {
    type: String,
    required: true,
    trim: true,
  },
  testingCode: {
    type: String,
    required: true,
    trim: true,
  },
});

// One title per course; the controller's pre-check gives the message, this closes the race.
exerciseSchema.index({ course: 1, title: 1 }, { unique: true });

export const ExerciseModel = mongoose.model("Exercise", exerciseSchema);
