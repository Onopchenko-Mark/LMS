// server/models/courseSchema.js
import mongoose from "mongoose";
const { Schema } = mongoose;

const courseSchema = new Schema(
  {
    courseID: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, trim: true },
    type: { type: String, default: "public" },

    instructor: {
      type: Schema.Types.ObjectId, // Use Schema.Types.ObjectId
      ref: "User",
      required: true,
    },
    students: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    tas: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    assignments: [
      {
        type: Schema.Types.ObjectId,
        ref: "Assignment",
      },
    ],
    posts: [
      {
        type: Schema.Types.ObjectId,
        ref: "Post",
      },
    ],
    startDate: { type: Date },
    endDate: {
      type: Date,
      validate: [
        function (value) {
          return this.startDate && value > this.startDate;
        },
        "End date must be after start date",
      ],
    },
  },
  // Enable timestamps here (tracks createdAt, and updatedAt)
  { timestamps: true }
);

courseSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

export const CourseModel = mongoose.model("Course", courseSchema);
