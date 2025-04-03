import { getGridFSBucket } from "../db/dbConfig.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";

export default async function uploadFileToGridFS(userId, file, location) {
  const bucket = getGridFSBucket();

  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(file.originalname, {
      metadata: {
        uploadedAt: new Date(),
        contentType: file.mimetype,
        size: file.size,
      },
    });

    console.log(`Starting upload: ${file.originalname}`);

    uploadStream.end(file.buffer); // ✅ Write buffer and close the stream

    uploadStream.on("finish", async () => {
      console.log(`Upload complete: ${uploadStream.id}`);

      try {
        // Create a new file document in FileModel
        const newFile = new FileModel({
          filename: file.originalname,
          uploadedBy: userId,
          location,
          fileId: uploadStream.id, // ✅ Awaited ID from GridFS
        });

        await newFile.save(); // ✅ Save to MongoDB

        resolve(newFile._id); // ✅ Return the saved file ID
      } catch (error) {
        console.error(`Error saving file document: ${error}`);
        reject(error);
      }
    });

    uploadStream.on("error", (error) => {
      console.error(`Upload error: ${error}`);
      reject(error);
    });
  });
}
