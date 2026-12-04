// Sign-in and sign-up are rate limited per client address (X-Forwarded-For, trusted in production)
// and failed sign-ins per address and account; plus the fixed-window limiter helper itself and the
// per-address cap on every API request (built here with a limit of 2).
// setup.js resets every limiter before each test.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import express from "express";
import { once } from "events";
import { createServer } from "http";
import { createApp } from "../src/app.js";
import { createSessionMiddleware } from "../src/config/session.js";
import { rateLimit, resetRateLimits } from "../src/lib/rateLimit.js";
import { errorHandler } from "../src/middleware/errors.js";
import { UserModel } from "../models/userSchema.js";
import { client } from "./setup.js";

const saved = process.env.NODE_ENV;
process.env.NODE_ENV = "production"; // trust proxy, so X-Forwarded-For becomes req.ip
const server = createServer(createApp({ session: createSessionMiddleware(client) })).listen(0, "127.0.0.1");
const capped = createServer(createApp({ session: (req, res, next) => next(), apiLimit: 2 })).listen(0, "127.0.0.1");
process.env.NODE_ENV = saved;

const fixed = rateLimit({ limit: 2, windowMs: 50, key: () => "k", message: "slow down" });
const failures = rateLimit({ limit: 2, windowMs: 60000, skipSuccessful: true, key: () => "k", message: "slow down" });
const probe = express();
probe.get("/fixed", fixed, (req, res) => res.json({}));
probe.get("/failures/:status", failures, (req, res) => res.status(Number(req.params.status)).json({}));
probe.use(errorHandler);
const probeServer = createServer(probe).listen(0, "127.0.0.1");
await Promise.all([server, probeServer, capped].map((s) => once(s, "listening")));

// Production cookies are Secure, so these assert on status and message only.
const post = (ip, path, body) => request.execute(server).keepOpen().post(path).set("X-Forwarded-For", ip).send(body);
const result = async (req) => {
  const res = await req;
  return [res.status, res.body.message];
};
const signin = (ip, email, password) => post(ip, "/api/signin", { email, password });
const SIGNIN = [429, "Too many sign-in attempts, try again later"];
const SIGNUP = [429, "Too many sign-ups, try again later"];
const EMAIL = "rl_user@test.com";
const PASSWORD = "pw123456";
const fail10 = async (ip, email = EMAIL) => {
  for (let i = 0; i < 10; i++) expect((await signin(ip, email, "wrong-pass")).status).to.equal(401);
};

describe("auth rate limits", () => {
  before(async () => expect((await post("198.51.100.1", "/api/signup", { username: "rl_user", email: EMAIL, password: PASSWORD })).status).to.equal(201));
  after(() => [server, probeServer, capped].forEach((s) => s.close()));

  it("the 11th failed sign-in for one email from one address is a 429, and then the right password is refused too", async () => {
    await fail10("203.0.113.1");
    const res = await signin("203.0.113.1", EMAIL, "wrong-pass");
    expect([res.status, res.body.message]).to.deep.equal(SIGNIN);
    expect(Number(res.headers["retry-after"])).to.be.a("number").and.to.be.above(0);
    expect(await result(signin("203.0.113.1", EMAIL, PASSWORD))).to.deep.equal(SIGNIN);
  });

  it("email case and spaces share one counter", async () => {
    await fail10("203.0.113.2", " Rl_User@Test.com ");
    expect(await result(signin("203.0.113.2", EMAIL, "wrong-pass"))).to.deep.equal(SIGNIN);
  });

  it("another address and another email are unaffected", async () => {
    await fail10("203.0.113.3");
    expect((await signin("203.0.113.4", EMAIL, PASSWORD)).status).to.equal(200);
    expect((await signin("203.0.113.3", "rl_other@test.com", "wrong-pass")).status).to.equal(401);
  });

  it("successful sign-ins do not count", async () => {
    for (let i = 0; i < 12; i++) expect((await signin("203.0.113.5", EMAIL, PASSWORD)).status).to.equal(200);
  });

  it("the per-address cap applies across emails and counts malformed requests", async () => {
    for (let i = 0; i < 100; i++) expect((await post("203.0.113.6", "/api/signin", {})).status).to.equal(400);
    expect(await result(signin("203.0.113.6", EMAIL, "wrong-pass"))).to.deep.equal(SIGNIN);
  });

  it("the 21st sign-up from one address is a 429 and creates no user", async () => {
    const up = (n) => post("203.0.113.7", "/api/signup", { username: `rl_up${n}`, email: `rl_up${n}@test.com`, password: PASSWORD });
    for (let n = 1; n <= 20; n++) expect((await up(n)).status).to.equal(201);
    expect(await result(up(21))).to.deep.equal(SIGNUP);
    expect(await UserModel.exists({ email: "rl_up21@test.com" })).to.equal(null);
  });

  it("malformed and refused sign-ups count", async () => {
    for (let i = 0; i < 20; i++) expect((await post("203.0.113.8", "/api/signup", {})).status).to.equal(400);
    expect(await result(post("203.0.113.8", "/api/signup", { username: "rl_late", email: "rl_late@test.com", password: PASSWORD }))).to.deep.equal(SIGNUP);
  });

  it("the API cap answers an address's 3rd request with a JSON 429 and RateLimit headers, and never counts /api/health", async () => {
    const get = (path, ip = "192.0.2.1") => request.execute(capped).keepOpen().get(path).set("X-Forwarded-For", ip);
    for (let i = 0; i < 3; i++) expect((await get("/api/health")).status).to.equal(200);
    for (let i = 0; i < 2; i++) expect((await get("/api/nope")).status).to.equal(404);
    // The proxy appends the real address, so a forged entry before it changes nothing.
    const res = await get("/api/nope", "198.51.100.9, 192.0.2.1");
    expect([res.status, res.body]).to.deep.equal([429, { message: "Too many requests, try again in a minute" }]);
    expect(res.headers["ratelimit-policy"]).to.match(/q=2; w=60/);
    expect(Number(res.headers["retry-after"])).to.be.above(0);
    expect((await get("/api/nope", "192.0.2.2")).status).to.equal(404);
  });

  it("the helper: windows expire, skipSuccessful counts failures only, and reset clears every limiter", async () => {
    const get = async (path) => (await request.execute(probeServer).keepOpen().get(path)).status;
    expect([await get("/fixed"), await get("/fixed"), await get("/fixed")]).to.deep.equal([200, 200, 429]);
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(await get("/fixed")).to.equal(200);
    for (let i = 0; i < 5; i++) expect(await get("/failures/200")).to.equal(200);
    expect([await get("/failures/401"), await get("/failures/401"), await get("/failures/401")]).to.deep.equal([401, 401, 429]);
    resetRateLimits();
    expect(await get("/failures/401")).to.equal(401);
  });
});
