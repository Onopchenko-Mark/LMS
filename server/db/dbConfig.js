import { mongoose } from "mongoose";
import { GridFSBucket } from "mongodb";
import dotenv from "dotenv";
dotenv.config(); // Load .env variables

let bucket;

const env = process.env.NODE_ENV || "development";
const dbConfig = {
  development: process.env.MONGO_URI_DEV,
  test: process.env.MONGO_URI_TEST,
  production: process.env.MONGO_URI_PROD,
};
const MONGO_URI = dbConfig[env];

export const connectToDatabase = async () => {

  if (process.env.NODE_ENV == "test") {
    await mongoose.connect(process.env.MONGO_URI_TEST );
    bucket = new GridFSBucket(mongoose.connection.db, {
      bucketName: "fs",
    });
    return;
  }
  try {
    // prevent warning
    await mongoose.connect(MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(`MongoDB connected: ${mongoose.connection.host}`);

    // Initialize GridFSBucket once the connection is ready
    bucket = new GridFSBucket(mongoose.connection.db, {
      bucketName: "fs",
    });

    console.log("GridFSBucket initialized successfully");
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1); // Exit the process with failure
  }
};

export const disconnectFromDatabase = async () => {
  await mongoose.disconnect();
};

export const dropDatabase = async () => {
  await mongoose.connection.dropDatabase();
};

// get GridFS bucket in other files
export const getGridFSBucket = () => {
  if (!bucket) {
    throw new Error(
      "GridFSBucket is not initialized. Call connectToDatabase first."
    );
  }
  return bucket;
};
