import mongoose from "mongoose";
const { Schema } = mongoose;

const gradeSchema = new Schema({
  mark: { type: Number, required: true },
  comments: [{
    comment: { type: String, required: true },
    date: { type: Date, default: Date.now }, // Automatically stores the timestamp
  }],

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

  files: [
    {
      type: Schema.Types.ObjectId,
      ref: "File",
    },
  ],

  updatedAt: { type: Date, default: Date.now },
});

gradeSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

export const GradeModel = mongoose.model("Grade", gradeSchema);
