import { mongoose } from "mongoose";

export const connectToDatabase = async () => {
  try {
    console.log(process.env.MONGO_URI);

    // prevent warning
    // const connection = await mongoose.connect(process.env.MONGO_URI, {
    //   useNewUrlParser: true,
    //   useUnifiedTopology: true,
    // });

    const connection = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${connection.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
  }
};

export const connectToTestDatabase = async () => {
  await mongoose.connect(process.env.MONGO_TEST_URI);
};

export const disconnectFromTestDatabase = async () => {
  await mongoose.disconnect();
}

