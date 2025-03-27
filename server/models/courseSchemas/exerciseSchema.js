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
    type: Schema.Types.ObjectId,
    ref: "File",
  },
  testingCode: {
    type: Schema.Types.ObjectId,
    ref: "File",
  },
});

export const ExerciseModel = mongoose.model("Exercise", exerciseSchema);
