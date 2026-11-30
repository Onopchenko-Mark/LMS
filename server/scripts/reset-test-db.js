// Drops the test database (replaces GET /integration for the Selenium run).
// Refuses unless NODE_ENV=test; it only ever connects to MONGO_URI_TEST.
import "dotenv/config";
import mongoose from "mongoose";

const uri = process.env.MONGO_URI_TEST;
if (process.env.NODE_ENV !== "test" || !uri) {
  console.error("Refusing to reset: needs NODE_ENV=test and MONGO_URI_TEST.");
  process.exit(1);
}
await mongoose.connect(uri);
await mongoose.connection.dropDatabase();
console.log(`Dropped ${mongoose.connection.name}`);
await mongoose.disconnect();
