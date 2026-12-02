import mongoose from "mongoose";
const { Schema } = mongoose;

const fileSchema = new Schema({
  filename: { type: String, required: true },
  uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  location: {
    // what object the file is uploaded to
    type: {
      type: String,
      enum: ["module", "quiz", "assignment", "grade", "exercise"],
      required: true,
    },
    // Dynamically references the type of material based on the provided id
    refId: {
      type: Schema.Types.ObjectId,
      required: true,
      refPath: "location.type",
    },
  },
  fileId: { type: Schema.Types.ObjectId, required: true, ref: "fs.files" }, // Reference to the GridFS file document
});
fileSchema.index({ uploadedBy: 1 }); // the per-user upload quota sums a user's files

export const FileModel = mongoose.model("File", fileSchema);
