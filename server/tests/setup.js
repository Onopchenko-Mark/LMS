// Mocha root setup (loaded via .mocharc.json `require`). Spec files build agents at
// import time, so this runs at load time: connect, drop leftovers of a killed run,
// build the Mongo-backed session, createApp, listen. The root afterAll hook cleans up.
import "dotenv/config";
import { once } from "events";
import { createServer } from "http";
import { connectToDatabase, disconnectFromDatabase, dropDatabase } from "../src/config/db.js";
import { createSessionMiddleware } from "../src/config/session.js";
import { createApp } from "../src/app.js";
import { resetRateLimits } from "../src/lib/rateLimit.js";

if (process.env.NODE_ENV !== "test") throw new Error("tests need NODE_ENV=test (they drop the database)");
export const client = await connectToDatabase();
await dropDatabase();

export const session = createSessionMiddleware(client);
// Pass this server (not the bare app) to chai-http: given an app it listens on "::" per
// agent but connects to 127.0.0.1, which can hit another local process on that port.
export const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");

export const mochaHooks = {
  beforeEach() {
    resetRateLimits(); // per-IP auth limits would otherwise accumulate across the whole suite
  },
  async afterAll() {
    server.close();
    await dropDatabase();
    await disconnectFromDatabase();
  },
};
