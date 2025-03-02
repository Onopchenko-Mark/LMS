// server/models/courseSchema.js
import mongoose from "mongoose";
const { Schema } = mongoose;

const courseSchema = new Schema({
  courseID: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String, trim: true },
  visibility: { type: String, default: "public" },
  price: { type: Number, default: 0 },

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
  difficulty: {
    type: String,
    enum: ["Beginner", "Intermediate", "Advanced"], // Restrict values
    default: "Beginner",
  },
  prerequisites: [
    {
      type: Schema.Types.ObjectId,
      ref: "Course", // Reference the Course model itself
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

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

courseSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

export const CourseModel = mongoose.model("Course", courseSchema);
