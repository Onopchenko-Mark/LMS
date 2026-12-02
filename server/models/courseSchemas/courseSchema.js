// server/models/courseSchema.js
import mongoose from "mongoose";
import "./announcementSchema.js";
import "./moduleSchema.js";

const { Schema } = mongoose;

const courseSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },

    description: { type: String, trim: true, default: "" }, // cards call description.length

    visibility: {
      type: String,
      enum: ["Public", "Private"],
      required: true,
    },
    status: {
      type: String,
      enum: ["Published", "Draft", "Archived"],
      default: "Draft",
    },

    price: { type: Number, default: 0 },

    difficulty: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
    },

    instructor: {
      type: Schema.Types.ObjectId,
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
    modules: [
      {
        type: Schema.Types.ObjectId,
        ref: "Module",
      },
    ],
    // These are the activity types that can be present in a course
    assignments: [
      {
        type: Schema.Types.ObjectId,
        ref: "Assignment",
      },
    ],
    exercises: [
      {
        type: Schema.Types.ObjectId,
        ref: "Exercise",
      },
    ],
    quizzes: [
      {
        type: Schema.Types.ObjectId,
        ref: "Quiz",
      },
    ],
    announcements: [
      {
        type: Schema.Types.ObjectId,
        ref: "Announcement",
      },
    ],
    prerequisites: [
      {
        // This is an array of topics the user should know before taking the course (i.e. JavaScript, React, etc.)
        type: String,
      },
    ],

    startDate: { type: Date },
    endDate: {
      type: Date,
      validate: {
        validator: function (value) {
          return value == null || !this.startDate || value > this.startDate;
        },
        message: "End date must be after start date",
      },
    },
  },
  { timestamps: true }
);

// More efficient querying by indexing fields (for example find all courses with a given instructor)
courseSchema.index({ instructor: 1 });
courseSchema.index({ students: 1 });
courseSchema.index({ tas: 1 });
// Titles are unique per instructor; the controller's pre-check gives the message, this closes the race.
courseSchema.index({ instructor: 1, title: 1 }, { unique: true });

export const CourseModel = mongoose.model("Course", courseSchema);
