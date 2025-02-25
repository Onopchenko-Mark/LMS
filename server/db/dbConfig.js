import { mongoose } from "mongoose";

const connectToDatabase = async () => {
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

export default connectToDatabase;
