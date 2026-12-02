import mongoose from "mongoose";
import "./quizSchema.js"; // registers Quiz for the activities refPath populate
const { Schema } = mongoose;

const moduleSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String, trim: true },
  course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
  activities: [
    {
      // Type of activity (quiz or assignment or exercise)
      type: {
        type: String,
        enum: ["Quiz", "Assignment", "Exercise"],
        required: true,
      },
      // Dynamically references the type of material based on the provided id
      content: {
        type: Schema.Types.ObjectId,
        required: true,
        refPath: "activities.type",
      },
    },
  ],
  files: [
    {
      type: Schema.Types.ObjectId,
      ref: "File",
    },
  ],
});

// One title per course; the controller's pre-check gives the message, this closes the race.
moduleSchema.index({ course: 1, title: 1 }, { unique: true });

export const ModuleModel = mongoose.model("Module", moduleSchema);
