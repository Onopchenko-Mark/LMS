// Usernames are unique (a database index). Renames every duplicate but the oldest account to the
// name with the smallest free number appended, then builds the index. Safe to run again. Uses the
// database for NODE_ENV, like the server.
import "dotenv/config";
import { connectToDatabase, disconnectFromDatabase } from "../src/config/db.js";
import { UserModel } from "../models/userSchema.js";

await connectToDatabase();
const groups = await UserModel.aggregate([
  { $group: { _id: "$username", ids: { $push: "$_id" }, n: { $sum: 1 } } },
  { $match: { n: { $gt: 1 } } },
]);
let renamed = 0;
for (const { _id: name, ids } of groups) {
  // ObjectIds sort by creation time: the first one keeps the name.
  for (const id of ids.sort((a, b) => String(a).localeCompare(String(b))).slice(1)) {
    let k = 1;
    while (await UserModel.exists({ username: `${name}${k}` })) k++;
    await UserModel.updateOne({ _id: id }, { username: `${name}${k}` });
    console.log(`${name} -> ${name}${k} (${id})`);
    renamed++;
  }
}
await UserModel.createIndexes();
console.log(`Renamed ${renamed} user(s); usernames are unique`);
await disconnectFromDatabase();
