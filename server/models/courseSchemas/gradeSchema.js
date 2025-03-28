import mongoose from "mongoose";
const { Schema } = mongoose;

const gradeSchema = new Schema({
  mark: { type: Number, required: true, default: -1 },
  submissionComments: [
    {
      comment: { type: String, required: true },
      date: { type: Date, default: Date.now },
    },
  ],
  feedbackComments: [
    {
      comment: { type: String, required: true },
      date: { type: Date, default: Date.now },
    },
  ],

  assignment: {
    type: Schema.Types.ObjectId,
    ref: "Assignment",
    required: true,
  },

  course: {
    type: Schema.Types.ObjectId,
    ref: "Course",
    required: true,
  },

  student: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  submissionFiles: [
    {
      type: Schema.Types.ObjectId,
      ref: "File",
    },
  ],
  feedbackFiles: [
    {
      type: Schema.Types.ObjectId,
      ref: "File",
    },
  ],

  submissionDate: { type: Date, required: true },
  feedbackDate: { type: Date, required: true },
});

export const GradeModel = mongoose.model("Grade", gradeSchema);
