import mongoose from "mongoose";
import { GridFSBucket } from "mongodb";
import { MONGO_URI_VARS } from "./env.js";

let bucket;

// Connects to the database for the current NODE_ENV and returns the MongoClient; rejects on failure.
export const connectToDatabase = async () => {
  await mongoose.connect(process.env[MONGO_URI_VARS[process.env.NODE_ENV || "development"]]);
  bucket = new GridFSBucket(mongoose.connection.db, { bucketName: "fs" });
  return mongoose.connection.getClient();
};

export const disconnectFromDatabase = () => mongoose.disconnect();

export const dropDatabase = () => mongoose.connection.dropDatabase();

// get GridFS bucket in other files
export const getGridFSBucket = () => {
  if (!bucket) {
    throw new Error("GridFSBucket is not initialized. Call connectToDatabase first.");
  }
  return bucket;
};
