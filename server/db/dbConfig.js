import { mongoose } from "mongoose";
import { GridFSBucket } from "mongodb";

let bucket;

export const connectToDatabase = async () => {
  if (process.env.NODE_ENV == "test") {
    await mongoose.connect(process.env.MONGO_TEST_URI);
    bucket = new GridFSBucket(mongoose.connection.db, {
      bucketName: "fs",
    });
    return;
  }
  try {
    console.log(process.env.MONGO_URI);
    // prevent warning
    // const connection = await mongoose.connect(process.env.MONGO_URI, {
    //   useNewUrlParser: true,
    //   useUnifiedTopology: true,
    // });
    await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${mongoose.connection.host}`);

    // Initialize GridFSBucket once the connection is ready
    bucket = new GridFSBucket(mongoose.connection.db, {
      bucketName: "fs",
    });

    console.log("GridFSBucket initialized successfully");
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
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
