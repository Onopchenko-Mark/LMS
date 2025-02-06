// Configuration setup for the db
import {mongoose} from "mongoose";

export function connectToDatabase() {
  mongoose
    .connect(process.env.MONGO_URL)
    .then(() => console.log("MongoDB connected"))
    .catch(() => console.log("MongoDB connection failed"));
}
