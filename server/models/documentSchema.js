import mongoose from "mongoose";
const { Schema, model, Types } = mongoose;

// A Quill document. kind "course": the course's shared document (_id = course id), open to every
// member. kind "note": a private study note, open to its owner while they are a course member.
const documentSchema = new Schema(
  {
    _id: { type: String, default: () => String(new Types.ObjectId()) },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    kind: { type: String, enum: ["course", "note"], required: true },
    owner: { type: Schema.Types.ObjectId, ref: "User", required() { return this.kind === "note"; } },
    title: String,
    data: Object,
  },
  { timestamps: true }
);
documentSchema.index({ course: 1, kind: 1, owner: 1 });

export const DocumentModel = model("Document", documentSchema);
