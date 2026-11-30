// Phase 3 step 8 (Google login): OAuth 2 code flow with a session state and nonce. The token
// exchange (google.verifyCode) is replaced here, so no request reaches Google. Covers the
// providers flag, the 404s without credentials, state/nonce/verified-email checks, find by
// googleId, linking by email, creation with a unique username, and password-less accounts.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import { once } from "events";
import { createServer } from "http";
import { createApp } from "../src/app.js";
import { google } from "../src/features/auth/google.service.js";
import { UserModel } from "../models/userSchema.js";
import { logger } from "../src/lib/logger.js";
import { session } from "./setup.js";

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
const realVerify = google.verifyCode;
const FAIL = `${process.env.FRONTEND_URL}/login?error=google`;
const DASHBOARD = `${process.env.FRONTEND_URL}/dashboard`;
const anon = () => request.agent(server);
const me = async (agent) => (await agent.get("/api/session")).body.user;
const ENV = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "SERVER_PUBLIC_URL"];
const savedEnv = Object.fromEntries(ENV.map((key) => [key, process.env[key]]));

// Runs fn with logger.error captured; returns fn's result and what it logged.
async function captureErrors(fn) {
  const [logged, real] = [[], logger.error];
  logger.error = (err) => logged.push(err);
  try {
    return { result: await fn(), logged };
  } finally {
    logger.error = real;
  }
}

// Runs the whole flow; `claims` overrides the verified ID token payload, `state` the returned state.
async function googleLogin(claims, { agent = anon(), state } = {}) {
  const start = await agent.get("/api/auth/google").redirects(0);
  expect(start.status).to.equal(302);
  const params = new URL(start.headers.location).searchParams;
  google.verifyCode = async () => ({ nonce: params.get("nonce"), email_verified: true, ...claims });
  const res = await agent.get("/api/auth/google/callback").query({ code: "c", state: state ?? params.get("state") }).redirects(0);
  expect(res.status).to.equal(302);
  return { agent, location: res.headers.location };
}

describe("Google login", () => {
  // A developer's server/.env must not change the expected client id or callback URL.
  before(() => {
    delete process.env.SERVER_PUBLIC_URL;
    Object.assign(process.env, { GOOGLE_CLIENT_ID: "test-client", GOOGLE_CLIENT_SECRET: "test-secret" });
  });
  after(() => {
    for (const key of ENV) if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
    google.verifyCode = realVerify;
    server.close();
  });

  it("providers reports google only when both credentials are set; the routes 404 otherwise", async () => {
    expect((await anon().get("/api/auth/providers")).body).to.deep.equal({ google: true });
    delete process.env.GOOGLE_CLIENT_SECRET;
    try {
      expect((await anon().get("/api/auth/providers")).body).to.deep.equal({ google: false });
      for (const path of ["/api/auth/google", "/api/auth/google/callback?code=c&state=s"])
        expect((await anon().get(path).redirects(0)).status).to.equal(404);
    } finally {
      process.env.GOOGLE_CLIENT_SECRET = "test-secret";
    }
  });

  it("start redirects to Google with the client id, callback URL, state and nonce", async () => {
    const res = await anon().get("/api/auth/google").redirects(0);
    const url = new URL(res.headers.location);
    expect(url.host).to.equal("accounts.google.com");
    expect(url.searchParams.get("client_id")).to.equal("test-client");
    expect(url.searchParams.get("redirect_uri")).to.equal(`http://localhost:${process.env.SERVER_PORT}/api/auth/google/callback`);
    expect(url.searchParams.get("state")).to.match(/^[0-9a-f]{32}$/);
    expect(url.searchParams.get("nonce")).to.match(/^[0-9a-f]{32}$/);
    process.env.SERVER_PUBLIC_URL = "https://lms.example.com";
    try {
      const again = new URL((await anon().get("/api/auth/google").redirects(0)).headers.location);
      expect(again.searchParams.get("redirect_uri")).to.equal("https://lms.example.com/api/auth/google/callback");
    } finally {
      delete process.env.SERVER_PUBLIC_URL;
    }
  });

  it("creates a password-less user with a unique username from the email, then finds it by googleId", async () => {
    await UserModel.create({ username: "gg_new", email: "gg_other@test.com", hash: "x" });
    const { agent, location } = await googleLogin({ sub: "g-new", email: "GG_New@test.com" });
    expect(location).to.equal(DASHBOARD);
    const user = await me(agent);
    expect(user).to.include({ username: "gg_new1", email: "gg_new@test.com", hasPassword: false });
    expect(user).to.not.have.any.keys("hash", "googleId");

    const again = await googleLogin({ sub: "g-new", email: "gg_changed@test.com" });
    expect(again.location).to.equal(DASHBOARD);
    expect((await me(again.agent))._id).to.equal(user._id);
    expect(await UserModel.countDocuments({ googleId: "g-new" })).to.equal(1);
  });

  it("links a verified email to the existing account, which keeps its password but loses its other sessions", async () => {
    const pw = anon();
    expect((await pw.post("/api/signup").send({ username: "gg_link", email: "gg_link@test.com", password: "pw123456" })).status).to.equal(201);
    const { _id } = await me(pw);
    const { agent, location } = await googleLogin({ sub: "g-link", email: "gg_link@test.com" });
    expect(location).to.equal(DASHBOARD);
    expect(await me(agent)).to.include({ _id, username: "gg_link", hasPassword: true });
    expect((await pw.get("/api/session")).status).to.equal(401);
    expect((await anon().post("/api/signin").send({ email: "gg_link@test.com", password: "pw123456" })).status).to.equal(200);
  });

  it("never links an email already linked to another Google account", async () => {
    await UserModel.create({ username: "gg_taken", email: "gg_taken@test.com", googleId: "g-first" });
    const { result, logged } = await captureErrors(() => googleLogin({ sub: "g-second", email: "gg_taken@test.com" }));
    const { agent, location } = result;
    expect(location).to.equal(FAIL);
    expect(logged).to.have.lengthOf(1); // the duplicate email, not an expected rejection
    expect((await agent.get("/api/session")).status).to.equal(401);
  });

  it("refuses a wrong or missing state, a wrong nonce and an unverified email silently, and logs a failed exchange", async () => {
    const cases = [
      [{ sub: "g-bad", email: "gg_bad@test.com" }, { state: "wrong" }],
      [{ sub: "g-bad", email: "gg_bad@test.com", nonce: "wrong" }],
      [{ sub: "g-bad", email: "gg_bad@test.com", email_verified: false }],
      [{ sub: "g-bad", email: "gg_bad@test.com", email_verified: "true" }],
    ];
    const { logged: silent } = await captureErrors(async () => {
      for (const [claims, opts] of cases) {
        const { agent, location } = await googleLogin(claims, opts);
        expect(location).to.equal(FAIL);
        expect((await agent.get("/api/session")).status).to.equal(401);
      }
      const noStart = await anon().get("/api/auth/google/callback?code=c&state=s").redirects(0);
      expect([noStart.status, noStart.headers.location]).to.deep.equal([302, FAIL]);
    });
    expect(silent).to.deep.equal([]);
    google.verifyCode = async () => {
      throw new Error("invalid_grant");
    };
    const agent = anon();
    const state = new URL((await agent.get("/api/auth/google").redirects(0)).headers.location).searchParams.get("state");
    const { result: failed, logged } = await captureErrors(() => agent.get("/api/auth/google/callback").query({ code: "c", state }).redirects(0));
    expect(logged.map((err) => err.message)).to.deep.equal(["invalid_grant"]);
    expect([failed.status, failed.headers.location]).to.deep.equal([302, FAIL]);
    expect(failed.text).to.not.include("invalid_grant");
    expect(await UserModel.exists({ email: "gg_bad@test.com" })).to.equal(null);
  });

  it("a state is single use", async () => {
    const agent = anon();
    const params = new URL((await agent.get("/api/auth/google").redirects(0)).headers.location).searchParams;
    google.verifyCode = async () => ({ sub: "g-once", email: "gg_once@test.com", email_verified: true, nonce: params.get("nonce") });
    const callback = () => agent.get("/api/auth/google/callback").query({ code: "c", state: params.get("state") }).redirects(0);
    expect((await callback()).headers.location).to.equal(DASHBOARD);
    expect((await callback()).headers.location).to.equal(FAIL);
  });

  it("password sign-in to a Google-only account is the generic 401, even with the dummy-hash password", async () => {
    await googleLogin({ sub: "g-only", email: "gg_only@test.com" });
    for (const password of ["pw123456", "no-such-user"]) {
      const res = await anon().post("/api/signin").send({ email: "gg_only@test.com", password });
      expect([res.status, res.body.message]).to.deep.equal([401, "Invalid credentials"]);
    }
  });

  it("a Google-only user sets a first password without a current one; later changes need it", async () => {
    const { agent } = await googleLogin({ sub: "g-pw", email: "gg_pw@test.com" });
    expect((await agent.patch("/api/users/me").send({ password: "first-pass" })).status).to.equal(200);
    expect(await me(agent)).to.include({ hasPassword: true });
    expect((await anon().post("/api/signin").send({ email: "gg_pw@test.com", password: "first-pass" })).status).to.equal(200);
    expect((await agent.patch("/api/users/me").send({ password: "second-pass" })).status).to.equal(403);
    expect((await agent.patch("/api/users/me").send({ password: "second-pass", currentPassword: "first-pass" })).status).to.equal(200);
  });

  it("the signed-in user can rename the generated username", async () => {
    const { agent } = await googleLogin({ sub: "g-rename", email: "gg_rename@test.com" });
    expect((await agent.patch("/api/users/me").send({ name: "gg_renamed" })).status).to.equal(200);
    expect(await me(agent)).to.include({ username: "gg_renamed" });
  });
});
