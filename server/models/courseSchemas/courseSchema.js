// server/models/courseSchema.js
import mongoose from "mongoose";
import "./announcementSchema.js";
import "./moduleSchema.js";

const { Schema } = mongoose;

const courseSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    // status: {
    //   type: String,
    //   enum: ["Public", "Private", "Draft", "Archived"],
    //   default: "Draft",
    //   required: true,
    // },
    visibility: {
      type: String,
      enum: ["Public", "Private", "Draft", "Archived"],
      default: "Draft",
      required: true,
      default: "Public",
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
    assignments: [
      {
        type: Schema.Types.ObjectId,
        ref: "Assignment",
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
          return !this.startDate || value > this.startDate;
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

export const CourseModel = mongoose.model("Course", courseSchema);
