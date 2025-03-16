import mongoose from "mongoose";

const { Schema } = mongoose;

const fileSchema = new Schema({
  filename: { type: String, required: true },
  size: { type: Number, required: true }, // Size of the file in bytes
  mimetype: { type: String, required: true }, // MIME type (e.g., 'application/pdf', 'image/png')
  uploadedAt: { type: Date, default: Date.now },
  module: { type: Schema.Types.ObjectId, ref: "Module" },
  fileId: { type: Schema.Types.ObjectId, required: true, ref: "fs.files" }, // Reference to the GridFS file document
});

export const FileModel = mongoose.model("File", fileSchema);
