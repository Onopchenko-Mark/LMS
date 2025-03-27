import mongoose from "mongoose";

export const populateFile = async (fileId) => {
  if (!fileId) return null;

  const fileDocument = await mongoose.connection.db
    .collection("fs.files")
    .findOne({ _id: fileId });

  if (!fileDocument) {
    console.warn(`File not found in GridFS for fileId: ${fileId}`);
    return null;
  }

  return {
    _id: fileDocument._id,
    fileId: fileId, // Keep this to match original schema
    filename: fileDocument.filename,
    contentType: fileDocument.metadata?.contentType || "unknown",
    url: `/api/modules/files/view/${file.fileId}`,
  };
};
