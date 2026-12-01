// Phase 5 step 2 (container healthcheck): GET /api/health needs no sign-in and never reaches the
// session; it is 200 {ok:true} while mongoose is connected and 503 {ok:false} otherwise.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import { once } from "events";
import { createServer } from "http";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";

// Every other route fails here, so a 200 proves the health route answers before the session.
const server = createServer(createApp({ session: (req, res, next) => next(new Error("session used")) }));
server.listen(0, "127.0.0.1");
await once(server, "listening");
const health = () => request.execute(server).get("/api/health");

describe("GET /api/health", () => {
  after(() => server.close());

  it("is 200 {ok:true} while the database is connected", async () => {
    const res = await health();
    expect([res.status, res.body]).to.deep.equal([200, { ok: true }]);
  });

  it("is 503 {ok:false} while the database is not connected", async () => {
    Object.defineProperty(mongoose.connection, "readyState", { value: mongoose.ConnectionStates.disconnected, configurable: true });
    try {
      const res = await health();
      expect([res.status, res.body]).to.deep.equal([503, { ok: false }]);
    } finally {
      delete mongoose.connection.readyState;
    }
  });
});
