// Renames duplicate titles so the unique title indexes can be built: courses per instructor,
// modules, assignments and exercises per course. The oldest item keeps its title, the others get
// " (2)", " (3)" ... (the first suffix that is free). Then builds the indexes. Idempotent. Uses the
// raw collections (not the models, whose automatic index build could race the renames) and the
// database for NODE_ENV, like the server.
import "dotenv/config";
import mongoose from "mongoose";
import { connectToDatabase, disconnectFromDatabase } from "../src/config/db.js";

await connectToDatabase();
let renamed = 0;
for (const [name, owner] of [["courses", "instructor"], ["modules", "course"], ["assignments", "course"], ["exercises", "course"]]) {
  const items = mongoose.connection.collection(name);
  const groups = await items.aggregate([
    { $sort: { _id: 1 } }, // ObjectId order is creation order, so ids[0] is the oldest
    { $group: { _id: { owner: `$${owner}`, title: "$title" }, ids: { $push: "$_id" }, n: { $sum: 1 } } },
    { $match: { n: { $gt: 1 } } },
  ]).toArray();
  for (const { _id: { owner: ownerId, title }, ids } of groups) {
    for (const _id of ids.slice(1)) {
      let k = 2;
      while (await items.findOne({ [owner]: ownerId, title: `${title} (${k})` })) k++;
      await items.updateOne({ _id }, { $set: { title: `${title} (${k})` } });
      console.log(`${name} ${_id}: "${title}" -> "${title} (${k})"`);
      renamed++;
    }
  }
  await items.createIndex({ [owner]: 1, title: 1 }, { unique: true });
}
console.log(`Renamed ${renamed} duplicate title(s)`);
await disconnectFromDatabase();
