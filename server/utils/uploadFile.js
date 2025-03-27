import { getGridFSBucket } from "../db/dbConfig.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";

export async function uploadFileToGridFS(file) {
  const bucket = getGridFSBucket();

  // Open an upload stream
  const uploadStream = bucket.openUploadStream(file.originalname, {
    metadata: {
      uploadedAt: new Date(),
      contentType: file.mimetype,
      size: file.size,
    },
  });

  console.log(`Starting upload: ${file.originalname}`);

  return new Promise((resolve, reject) => {
    uploadStream.write(file.buffer, () => {
      console.log(`Finished writing buffer for: ${file.originalname}`);
      uploadStream.end();
    });

    uploadStream.on("finish", () => {
      console.log(`Upload complete: ${uploadStream.id}`);
      resolve(uploadStream.id);
    });

    uploadStream.on("error", (error) => {
      console.error(`Upload error: ${error}`);
      reject(error);
    });
  });
}

export default async function uploadFile(userId, file, location) {
  // Upload the file to GridFS
  const fileId = await uploadFileToGridFS(file);

  // Create a new file document in FileModel
  const newFile = new FileModel({
    filename: file.originalname,
    uploadedBy: userId,
    location,
    fileId, // This will be the GridFS file ID
  });

  // Save the new file document to the database
  await newFile.save();

  return newFile._id; // Return the file document's _id
}
