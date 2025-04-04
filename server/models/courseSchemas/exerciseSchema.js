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

export const ExerciseModel = mongoose.model("Exercise", exerciseSchema);
