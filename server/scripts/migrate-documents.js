// Brings the documents collection to one shared document per course. Idempotent. Uses the database
// for NODE_ENV.
//  - Deletes the private notes of the removed Notes feature (kind "note"). They cannot be recovered.
//  - Gives every older course document its course (= its _id) and drops the unused owner (a
//    username or creator id) and sharedUsers fields.
import "dotenv/config";
import mongoose from "mongoose";
import { connectToDatabase, disconnectFromDatabase } from "../src/config/db.js";

await connectToDatabase();
const documents = mongoose.connection.collection("documents");
const { deletedCount } = await documents.deleteMany({ kind: "note" });
const { modifiedCount } = await documents.updateMany({ course: { $exists: false } }, [
  { $set: { course: { $convert: { input: "$_id", to: "objectId", onError: null } } } },
  { $unset: ["owner", "sharedUsers"] },
]);
console.log(`Deleted ${deletedCount} private note(s), migrated ${modifiedCount} course document(s)`);
await disconnectFromDatabase();
