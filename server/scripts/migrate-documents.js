// Gives every pre-notes document (no `kind`) the course fields: kind "course" and course = its _id
// (the course id), and drops the old owner (a username or creator id) and sharedUsers fields.
// Idempotent: documents that already have a kind are left alone. Uses the database for NODE_ENV.
import "dotenv/config";
import mongoose from "mongoose";
import { connectToDatabase, disconnectFromDatabase } from "../src/config/db.js";

await connectToDatabase();
const { modifiedCount } = await mongoose.connection.collection("documents").updateMany({ kind: { $exists: false } }, [
  { $set: { kind: "course", course: { $convert: { input: "$_id", to: "objectId", onError: null } } } },
  { $unset: ["owner", "sharedUsers"] },
]);
console.log(`Migrated ${modifiedCount} course document(s)`);
await disconnectFromDatabase();
