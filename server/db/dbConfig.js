import { mongoose } from "mongoose";

export const connectToDatabase = async () => {
  if (process.env.NODE_ENV == "test") {
    await mongoose.connect(process.env.MONGO_TEST_URI);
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
