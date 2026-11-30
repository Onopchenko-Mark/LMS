// Converts Assignment.dueDate strings (the old format) to Dates with toDueDate's rule; "" or an
// unparsable value becomes null. Idempotent: only string values are touched. Uses the database
// for NODE_ENV, like the server.
import "dotenv/config";
import mongoose from "mongoose";
import { connectToDatabase, disconnectFromDatabase } from "../src/config/db.js";
import { toDueDate } from "../src/lib/dueDate.js";

await connectToDatabase();
const assignments = mongoose.connection.collection("assignments");
const old = await assignments.find({ dueDate: { $type: "string" } }, { projection: { dueDate: 1 } }).toArray();
for (const { _id, dueDate } of old) {
  const date = toDueDate(dueDate.trim());
  await assignments.updateOne({ _id }, { $set: { dueDate: isNaN(date) ? null : date } });
}
console.log(`Converted ${old.length} due date(s)`);
await disconnectFromDatabase();
