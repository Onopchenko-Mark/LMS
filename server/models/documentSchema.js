import mongoose from "mongoose";
const { Schema, model } = mongoose;

// A course's shared Quill document, open to every member of the course. Its _id is the course id.
const documentSchema = new Schema(
  {
    _id: String,
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    title: String,
    data: Object,
    // Count of accepted changes (features/documents/docState.js); missing means 0.
    version: { type: Number, default: 0 },
  },
  { timestamps: true }
);
documentSchema.index({ course: 1 });

export const DocumentModel = model("Document", documentSchema);
