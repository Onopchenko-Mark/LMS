// Step 12 (document sockets): only signed-in course members open a course document (C4), the id is
// validated ({$ne: null}), bad input answers document-error and never crashes (H10), and signout
// disconnects that browser session's sockets only. Signing out elsewhere (password change, Google
// link) drops the other sessions' sockets, a member who leaves or is removed leaves the document,
// and a rename reaches open documents. Own server with Socket.IO attached.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import { once } from "events";
import { createServer } from "http";
import { Types } from "mongoose";
import { Server } from "socket.io";
import { io as connect } from "socket.io-client";
import { createApp } from "../src/app.js";
import { attachSockets } from "../src/features/documents/documents.socket.js";
import { google } from "../src/features/auth/google.service.js";
import { DocumentModel } from "../models/documentSchema.js";
import { session } from "./setup.js";

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
const io = new Server(server);
attachSockets(io, session);
const f = {};
const clients = [];

async function newUser(name) {
  const agent = request.agent(server);
  const res = await agent.post("/api/signup").send({ username: `doc_${name}`, email: `doc_${name}@test.com`, password: "pw123456" });
  expect(res.status, res.text).to.equal(201);
  return { agent, cookie: res.headers["set-cookie"][0].split(";")[0] };
}
function open(cookie) {
  const s = connect(`http://127.0.0.1:${server.address().port}`, {
    transports: ["websocket"], reconnection: false, forceNew: true, extraHeaders: cookie ? { cookie } : {},
  });
  clients.push(s);
  return s;
}
// Resolves with [event, ...args] for the first of `events` that `s` receives.
const first = (s, ...events) => new Promise((resolve) => events.forEach((ev) => s.once(ev, (...a) => resolve([ev, ...a]))));
const openDoc = async (cookie, id = f.courseId) => {
  const s = open(cookie);
  s.emit("get-document", id);
  return [s, await first(s, "load-document", "document-error")];
};
// Resolves with the usernames of the first active-users list on `s` that passes `test`.
const usersUntil = (s, test) => new Promise((resolve) => {
  const on = (list) => {
    const names = list.map((u) => u.username);
    if (!test(names)) return;
    s.off("active-users", on);
    resolve(names);
  };
  s.on("active-users", on);
});
const cookieOf = (res) => res.headers["set-cookie"].find((c) => c.startsWith("lms.sid=")).split(";")[0];

describe("document sockets", () => {
  before(async () => {
    for (const who of ["instructor", "student", "outsider"]) f[who] = await newUser(who);
    const course = await f.instructor.agent.post("/api/courses").send({ title: "doc_course", visibility: "Public", status: "Published" });
    f.courseId = course.body._id;
    expect((await f.student.agent.post(`/api/courses/${f.courseId}/join`)).status).to.equal(200);
  });
  after(() => {
    clients.forEach((s) => s.close());
    io.close();
  });

  it("an anonymous socket gets connect_error unauthorized", async () => {
    const [ev, err] = await first(open(), "connect", "connect_error");
    expect([ev, err.message]).to.deep.equal(["connect_error", "unauthorized"]);
  });

  it("a non-member, an operator payload and a malformed id get document-error, not the document", async () => {
    for (const [who, id] of [["outsider", undefined], ["student", { $ne: null }], ["student", "abc"]])
      expect((await openDoc(f[who].cookie, id))[1][0], who).to.equal("document-error");
  });

  it("a private note left over from the removed Notes feature does not open, and its routes are gone", async () => {
    const { user } = (await f.student.agent.get("/api/session")).body;
    const note = "5f0000000000000000000001";
    await DocumentModel.collection.insertOne({ _id: note, kind: "note", course: new Types.ObjectId(f.courseId), owner: new Types.ObjectId(user._id) });
    expect((await openDoc(f.student.cookie, note))[1][0]).to.equal("document-error");
    expect((await f.student.agent.get(`/api/courses/${f.courseId}/notes`)).status).to.equal(404);
    expect((await f.student.agent.delete(`/api/notes/${note}`)).status).to.equal(404);
  });

  it("members edit together; send-changes without ops leaves the server up", async () => {
    const [a, [loaded]] = await openDoc(f.instructor.cookie);
    const [b] = await openDoc(f.student.cookie);
    expect(loaded).to.equal("load-document");
    b.emit("update-cursor", 2, f.courseId);
    expect((await first(a, "receive-cursors"))[1].map((c) => [c.username, c.cursorIndex])).to.deep.equal([["doc_student", 2]]);
    b.emit("send-changes", {});
    expect((await first(b, "document-error"))[1]).to.equal("Invalid request");
    b.emit("send-changes", { ops: [{ insert: "hi" }] });
    expect((await first(a, "receive-changes"))[1]).to.deep.equal({ ops: [{ insert: "hi" }] });
    await b.timeout(4000).emitWithAck("save-document", { ops: [{ insert: "hi\n" }] });
    b.emit("update-title", "doc_title");
    await first(a, "document-title-updated");
    expect(await DocumentModel.findById(f.courseId, "-_id title data").lean()).to.deep.equal({ title: "doc_title", data: { ops: [{ insert: "hi\n" }] } });
    b.close();
    expect((await first(a, "active-users"))[1].map((u) => u.username)).to.deep.equal(["doc_instructor"]);
  });

  it("a password change disconnects the user's sockets on other sessions only", async () => {
    const me = await newUser("pwsock");
    expect((await me.agent.post(`/api/courses/${f.courseId}/join`)).status).to.equal(200);
    const otherCookie = cookieOf(await request.agent(server).post("/api/signin").send({ email: "doc_pwsock@test.com", password: "pw123456" }));
    const [mine] = await openDoc(me.cookie);
    const [theirs] = await openDoc(otherCookie);
    const [bystander] = await openDoc(f.student.cookie);
    expect((await me.agent.patch("/api/users/me").send({ password: "newpass99", currentPassword: "wrong" })).status).to.equal(403);
    expect(theirs.connected, "a refused change drops nothing").to.equal(true);
    const dropped = first(theirs, "disconnect");
    expect((await me.agent.patch("/api/users/me").send({ password: "newpass99", currentPassword: "pw123456" })).status).to.equal(200);
    expect((await dropped)[1]).to.equal("io server disconnect");
    expect([mine.connected, bystander.connected]).to.deep.equal([true, true]);
    mine.emit("get-document", f.courseId);
    expect((await first(mine, "load-document", "document-error"))[0]).to.equal("load-document");
    const [ev, err] = await first(open(otherCookie), "connect", "connect_error");
    expect([ev, err.message]).to.deep.equal(["connect_error", "unauthorized"]);
  });

  it("linking a Google account disconnects the squatter's sockets", async () => {
    const saved = { GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET };
    const realVerify = google.verifyCode;
    Object.assign(process.env, { GOOGLE_CLIENT_ID: "test-client", GOOGLE_CLIENT_SECRET: "test-secret" });
    try {
      const squatter = await newUser("gsquat");
      expect((await squatter.agent.post(`/api/courses/${f.courseId}/join`)).status).to.equal(200);
      const [s] = await openDoc(squatter.cookie);
      const [bystander] = await openDoc(f.student.cookie);
      const dropped = first(s, "disconnect");
      const owner = request.agent(server);
      const params = new URL((await owner.get("/api/auth/google").redirects(0)).headers.location).searchParams;
      google.verifyCode = async () => ({ sub: "g-doc-squat", email: "doc_gsquat@test.com", email_verified: true, nonce: params.get("nonce") });
      const res = await owner.get("/api/auth/google/callback").query({ code: "c", state: params.get("state") }).redirects(0);
      expect(res.headers.location).to.equal(`${process.env.FRONTEND_URL}/dashboard`);
      expect((await dropped)[1]).to.equal("io server disconnect");
      expect(bystander.connected).to.equal(true);
      expect((await openDoc(cookieOf(res)))[1][0], "the owner's new session opens it").to.equal("load-document");
    } finally {
      google.verifyCode = realVerify;
      for (const [key, value] of Object.entries(saved)) if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it("a rename updates open documents at once; a stale session joins under the current name", async () => {
    const renamer = await newUser("renamer");
    expect((await renamer.agent.post(`/api/courses/${f.courseId}/join`)).status).to.equal(200);
    const stale = cookieOf(await request.agent(server).post("/api/signin").send({ email: "doc_renamer@test.com", password: "pw123456" }));
    await openDoc(renamer.cookie);
    const [watcher] = await openDoc(f.student.cookie);
    const renamed = usersUntil(watcher, (names) => names.includes("doc_renamed"));
    expect((await renamer.agent.patch("/api/users/me").send({ name: "doc_renamed" })).status).to.equal(200);
    expect(await renamed).to.not.include("doc_renamer");
    const joined = usersUntil(watcher, (names) => names.filter((n) => n === "doc_renamed").length === 2);
    const [c, [ev]] = await openDoc(stale);
    expect(ev).to.equal("load-document");
    expect(await joined).to.not.include("doc_renamer");
    c.emit("request-user-info");
    expect((await first(c, "user-info"))[1].username).to.equal("doc_renamed");
  });

  it("a student who leaves and a removed TA leave the open document but stay connected", async () => {
    const leaver = await newUser("leaver");
    const ta = await newUser("ta");
    expect((await leaver.agent.post(`/api/courses/${f.courseId}/join`)).status).to.equal(200);
    expect((await f.instructor.agent.post(`/api/courses/${f.courseId}/members`).send({ email: "doc_ta@test.com", role: "ta" })).status).to.equal(201);
    const [inst] = await openDoc(f.instructor.cookie);
    const both = usersUntil(inst, (names) => names.includes("doc_leaver") && names.includes("doc_ta"));
    const [l] = await openDoc(leaver.cookie);
    const [t] = await openDoc(ta.cookie);
    await both;
    const instSeen = [];
    for (const ev of ["document-revoked", "receive-changes", "document-title-updated"]) inst.on(ev, (...a) => instSeen.push([ev, ...a]));
    expect((await f.instructor.agent.post(`/api/courses/${f.courseId}/leave`)).status, "a refused leave evicts nothing").to.equal(403);

    const revoked = Promise.all([first(l, "document-revoked"), first(t, "document-revoked")]);
    const gone = usersUntil(inst, (names) => !names.includes("doc_leaver") && !names.includes("doc_ta"));
    expect((await leaver.agent.post(`/api/courses/${f.courseId}/leave`)).status).to.equal(204);
    const taId = (await ta.agent.get("/api/session")).body.user._id;
    expect((await f.instructor.agent.delete(`/api/courses/${f.courseId}/members/${taId}`)).status).to.equal(200);
    await revoked;
    await gone;

    const stored = await DocumentModel.findById(f.courseId, "-_id title data").lean();
    const leaked = [];
    for (const s of [l, t]) {
      s.on("receive-changes", (c) => leaked.push(c));
      s.emit("send-changes", { ops: [{ insert: "x" }] });
      s.emit("save-document", { ops: [{ insert: "vandal\n" }] });
      s.emit("update-title", "vandal");
    }
    inst.emit("send-changes", { ops: [{ insert: "after" }] });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(await DocumentModel.findById(f.courseId, "-_id title data").lean()).to.deep.equal(stored);
    expect([leaked, instSeen]).to.deep.equal([[], []]);
    expect([l.connected, t.connected]).to.deep.equal([true, true]);
    l.emit("get-document", f.courseId);
    expect(await first(l, "load-document", "document-error")).to.deep.equal(["document-error", "You do not have access to this document"]);
  });

  it("signout disconnects that session's sockets only", async () => {
    const other = request.agent(server);
    const res = await other.post("/api/signin").send({ email: "doc_instructor@test.com", password: "pw123456" });
    const [mine] = await openDoc(f.instructor.cookie);
    const [theirs] = await openDoc(res.headers["set-cookie"][0].split(";")[0]);
    const dropped = first(mine, "disconnect");
    await f.instructor.agent.post("/api/signout").send({});
    expect((await dropped)[1]).to.equal("io server disconnect");
    expect(theirs.connected).to.equal(true);
  });

  it("the REST /api/documents routes are gone", async () => {
    for (const method of ["post", "delete"]) expect((await f.student.agent[method](`/api/documents/${f.courseId}`)).status).to.equal(404);
  });
});
