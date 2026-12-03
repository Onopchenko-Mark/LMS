// Step 12 (document sockets): only signed-in course members open a course document (C4), the id is
// validated ({$ne: null}), bad input answers document-error and never crashes (H10), and signout
// disconnects that browser session's sockets only. Signing out elsewhere (password change, Google
// link) drops the other sessions' sockets, a member who leaves or is removed leaves the document,
// and a rename reaches open documents. Edits are versioned changes the server transforms, applies
// to its own copy and stores. Own server with Socket.IO attached.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import { once } from "events";
import { createServer } from "http";
import { Types } from "mongoose";
import Delta from "quill-delta";
import { Server } from "socket.io";
import { io as connect } from "socket.io-client";
import { createApp } from "../src/app.js";
import { attachSockets, SOCKET_OPTIONS } from "../src/features/documents/documents.socket.js";
import { google } from "../src/features/auth/google.service.js";
import { limits, resetStorageCache, storageFull } from "../src/lib/quotas.js";
import * as presence from "../src/features/documents/presence.js";
import { DocumentModel } from "../models/documentSchema.js";
import { session } from "./setup.js";

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
const io = new Server(server, SOCKET_OPTIONS);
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// A new course (and so a new, empty document) with f.student as a member.
const freshDoc = async (title) => {
  const c = await f.instructor.agent.post("/api/courses").send({ title, visibility: "Public", status: "Published" });
  expect((await f.student.agent.post(`/api/courses/${c.body._id}/join`)).status).to.equal(200);
  return c.body._id;
};
const stored = (id) => DocumentModel.findById(id, "-_id data version").lean();
// Sends a change and resolves with the version the server acked.
const send = (s, version, ops) => s.timeout(8000).emitWithAck("send-changes", { version, ops });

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
    const [b, [, { version }]] = await openDoc(f.student.cookie);
    expect(loaded).to.equal("load-document");
    b.emit("update-cursor", 2, f.courseId);
    expect((await first(a, "receive-cursors"))[1].map((c) => [c.username, c.cursorIndex])).to.deep.equal([["doc_student", 2]]);
    b.emit("send-changes", {});
    expect((await first(b, "document-error"))[1]).to.equal("Invalid request");
    b.emit("send-changes", { version, ops: [{ insert: "hi" }] });
    expect((await first(a, "receive-changes"))[1]).to.deep.equal({ version: version + 1, ops: [{ insert: "hi" }] });
    await b.timeout(4000).emitWithAck("save-document", null);
    let echoed = false;
    b.on("document-title-updated", () => { echoed = true; });
    const relayed = first(a, "document-title-updated");
    await b.timeout(4000).emitWithAck("update-title", "doc_title");
    expect((await relayed)[1]).to.equal("doc_title");
    expect(echoed, "sender got its own title back").to.equal(false);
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
    // One entry per user: the stale session's join must not bring the old name back.
    const joined = first(watcher, "active-users");
    const [c, [ev]] = await openDoc(stale);
    expect(ev).to.equal("load-document");
    expect((await joined)[1].map((u) => u.username)).to.include("doc_renamed").and.not.include("doc_renamer");
    c.emit("request-user-info");
    expect((await first(c, "user-info"))[1].username).to.equal("doc_renamed");
  });

  it("a student who leaves and a removed TA leave the open document but stay connected", async () => {
    const leaver = await newUser("leaver");
    const ta = await newUser("ta");
    expect((await leaver.agent.post(`/api/courses/${f.courseId}/join`)).status).to.equal(200);
    expect((await f.instructor.agent.post(`/api/courses/${f.courseId}/members`).send({ email: "doc_ta@test.com", role: "ta" })).status).to.equal(201);
    const [inst, [, { version }]] = await openDoc(f.instructor.cookie);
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

    const before = await DocumentModel.findById(f.courseId, "-_id title data").lean();
    const leaked = [];
    for (const s of [l, t]) {
      s.on("receive-changes", (c) => leaked.push(c));
      s.emit("send-changes", { version, ops: [{ insert: "x" }] });
      s.emit("save-document", { ops: [{ insert: "vandal\n" }] });
      s.emit("update-title", "vandal");
    }
    await send(inst, version, [{ insert: "after" }]);
    await sleep(200);
    expect(await DocumentModel.findById(f.courseId, "-_id title data").lean()).to.deep.equal(before);
    expect([leaked, instSeen]).to.deep.equal([[], []]);
    expect([l.connected, t.connected]).to.deep.equal([true, true]);
    l.emit("get-document", f.courseId);
    expect(await first(l, "load-document", "document-error")).to.deep.equal(["document-error", "You do not have access to this document"]);
  });

  it("concurrent changes from the same base converge, the first accepted first; saves store the server copy", async () => {
    const id = await freshDoc("doc_ot");
    const [a, [, { version: v }]] = await openDoc(f.instructor.cookie, id);
    const [b] = await openDoc(f.student.cookie, id);
    expect(await send(a, v, [{ insert: "a" }])).to.equal(v + 1);
    const got = first(a, "receive-changes");
    expect(await send(b, v, [{ insert: "b" }])).to.equal(v + 2);
    expect((await got)[1]).to.deep.equal({ version: v + 2, ops: [{ retain: 1 }, { insert: "b" }] });
    await b.timeout(4000).emitWithAck("save-document", { ops: [{ insert: "evil\n" }] });
    expect(await stored(id)).to.deep.equal({ data: { ops: [{ insert: "ab\n" }] }, version: v + 2 });
  });

  it("a change from an unknown version or past the end gets the server copy back and changes nothing", async () => {
    const id = await freshDoc("doc_resync");
    const { updatedAt } = await DocumentModel.findById(id, "updatedAt").lean();
    const [a, [, { version }]] = await openDoc(f.instructor.cookie, id);
    const [b] = await openDoc(f.student.cookie, id);
    let relayed = false;
    a.on("receive-changes", () => (relayed = true));
    for (const [v, ops] of [[version + 5, [{ insert: "z" }]], [version, [{ retain: 50 }, { insert: "z" }]]]) {
      b.emit("send-changes", { version: v, ops });
      expect((await first(b, "document-resync"))[1]).to.deep.equal({ data: { ops: [{ insert: "\n" }] }, version });
    }
    await b.timeout(4000).emitWithAck("save-document", null);
    await sleep(300);
    expect(relayed).to.equal(false);
    expect((await stored(id)).data, "opening, failed changes and saves write nothing").to.equal("");
    a.close();
    b.close();
    await sleep(300);
    expect(await DocumentModel.findById(id, "-_id data updatedAt").lean(), "nor does the last leave").to.deep.equal({ data: "", updatedAt });
  });

  it("a member who opens the document mid-edit loads the unsaved edits; the last to leave stores them", async () => {
    const id = await freshDoc("doc_live");
    const [a, [, { version }]] = await openDoc(f.instructor.cookie, id);
    await send(a, version, [{ insert: "abc" }]);
    const [b, [, doc]] = await openDoc(f.student.cookie, id);
    expect(doc).to.include({ version: version + 1 }).and.to.deep.include({ data: { ops: [{ insert: "abc\n" }] } });
    const got = first(b, "receive-changes");
    await send(a, version + 1, [{ retain: 3 }, { insert: "d" }]);
    expect(new Delta(doc.data).compose(new Delta((await got)[1].ops)).ops).to.deep.equal([{ insert: "abcd\n" }]);
    a.close();
    b.close();
    // Well before the timed write (1 s after the edit): this is the write on leaving.
    for (let i = 0; i < 12 && (await stored(id)).version !== version + 2; i++) await sleep(50);
    expect(await stored(id)).to.deep.equal({ data: { ops: [{ insert: "abcd\n" }] }, version: version + 2 });
  });

  it("changes with embeds or attributes outside the editor's formats are rejected; editor changes still work", async () => {
    const id = await freshDoc("doc_formats");
    const [a, [, { version }]] = await openDoc(f.instructor.cookie, id);
    const [b] = await openDoc(f.student.cookie, id);
    const bad = [
      [{ insert: { video: "https://example.com" } }], [{ insert: { formula: "x" } }],
      [{ insert: { image: "https://example.com/a.png", video: "x" } }], [{ insert: "x", attributes: { onclick: "y" } }],
      [{ insert: "x", delete: 1 }], [{ retain: 0 }], [{ retain: -1 }], [{ delete: 1.5 }], [{ insert: { image: "javascript:alert(1)" } }],
    ];
    for (const ops of bad) {
      b.emit("send-changes", { version, ops });
      expect((await first(b, "document-error"))[1], JSON.stringify(ops)).to.equal("Invalid request");
    }
    const good = [
      [{ insert: "hi" }, { insert: { image: "data:image/png;base64,AAAA" } }, { insert: { image: "https://example.com/a.png" } }, { insert: "\n", attributes: { list: "ordered" } }],
      [{ retain: 1, attributes: { bold: true } }, { retain: 1, attributes: { bold: null } }, { delete: 2 }],
      [{ insert: { image: "https://example.com/a.png" }, attributes: { alt: "logo", width: "100" } }],
    ];
    for (const [i, ops] of good.entries()) {
      const got = first(a, "receive-changes");
      await send(b, version + i, ops);
      expect((await got)[1]).to.deep.equal({ version: version + i + 1, ops });
    }
    await b.timeout(4000).emitWithAck("save-document", null);
    expect((await stored(id)).data.ops).to.deep.equal([
      { insert: { image: "https://example.com/a.png" }, attributes: { alt: "logo", width: "100" } },
      { insert: "h", attributes: { bold: true } }, { insert: "i" }, { insert: "\n", attributes: { list: "ordered" } }, { insert: "\n" },
    ]);
  });

  it("a stored embed or attribute the editor no longer registers is left out of the loaded copy", async () => {
    const id = await freshDoc("doc_legacy");
    const data = { ops: [{ insert: "A" }, { insert: { video: "https://x" } }, { insert: "B", attributes: { bold: true, onclick: "y" } }, { insert: "\n" }] };
    await DocumentModel.updateOne({ _id: id }, { data });
    const [, [ev, doc]] = await openDoc(f.instructor.cookie, id);
    expect(ev).to.equal("load-document");
    expect(doc.data.ops).to.deep.equal([{ insert: "A" }, { insert: "B", attributes: { bold: true } }, { insert: "\n" }]);
  });

  it("an inline image over 1 MB is stored; a message over the socket limit drops the connection", async () => {
    const id = await freshDoc("doc_big");
    const [s, [, { version }]] = await openDoc(f.instructor.cookie, id);
    await send(s, version, [{ insert: { image: "data:image/png;base64," + "A".repeat(1_500_000) } }]);
    await s.timeout(8000).emitWithAck("save-document", null);
    expect((await stored(id)).data.ops[0].insert.image.length).to.equal(1_500_000 + 22);
    const dropped = first(s, "disconnect");
    s.emit("send-changes", { version: version + 1, ops: [{ insert: "x".repeat(SOCKET_OPTIONS.maxHttpBufferSize) }] });
    expect((await dropped)[1]).to.equal("transport close");
    expect((await stored(id)).version).to.equal(version + 1);
  });

  it("a change over the size cap, or one that grows the document while storage is nearly full, is refused", async () => {
    const id = await freshDoc("doc_quota");
    const [a, [, { version }]] = await openDoc(f.instructor.cookie, id);
    const [b] = await openDoc(f.student.cookie, id);
    const relayed = [];
    a.on("receive-changes", (c) => relayed.push(c.version));
    const saved = { ...limits };
    try {
      limits.maxDocumentBytes = 100;
      b.emit("send-changes", { version, ops: [{ insert: "x".repeat(200) }] });
      expect((await first(b, "document-refused"))[1]).to.deep.equal(
        { message: "This document is too large to save.", data: { ops: [{ insert: "\n" }] }, version });
      expect(await send(b, version, [{ insert: "a longer text" }])).to.equal(version + 1);
      Object.assign(limits, saved, { storageSoftLimitBytes: 1 });
      resetStorageCache();
      await storageFull();
      b.emit("send-changes", { version: version + 1, ops: [{ insert: "more" }] });
      expect((await first(b, "document-refused"))[1].message).to.equal("Storage is almost full. Try again later.");
      expect(await send(b, version + 1, [{ delete: 9 }])).to.equal(version + 2); // shrinking: allowed
      await b.timeout(4000).emitWithAck("save-document", null);
      expect(await stored(id)).to.deep.equal({ data: { ops: [{ insert: "text\n" }] }, version: version + 2 });
      expect(relayed).to.deep.equal([version + 1, version + 2]);
    } finally {
      Object.assign(limits, saved);
      resetStorageCache();
    }
  });

  it("a socket that has not (re)joined the document is ignored until get-document admits it", async () => {
    const id = await freshDoc("doc_rejoin");
    const s = open(f.instructor.cookie);
    await first(s, "connect");
    const err = await s.timeout(300).emitWithAck("send-changes", { version: 0, ops: [{ insert: "early" }] }).catch((e) => e);
    expect(err).to.be.instanceOf(Error);
    s.emit("get-document", id);
    expect((await first(s, "load-document"))[1].data).to.deep.equal({ ops: [{ insert: "\n" }] });
  });

  it("a title of 200 characters is stored; a longer one is refused but still acknowledged", async () => {
    const [s] = await openDoc(f.student.cookie);
    const stored = async () => (await DocumentModel.findById(f.courseId, "title").lean()).title;
    await s.timeout(4000).emitWithAck("update-title", "t".repeat(200));
    expect(await stored()).to.equal("t".repeat(200));
    const error = first(s, "document-error", "document-title-updated");
    await s.timeout(4000).emitWithAck("update-title", "t".repeat(201));
    expect(await error).to.deep.equal(["document-error", "Invalid request"]);
    expect(await stored()).to.equal("t".repeat(200));
  });

  it("a null cursor clears the caret; invalid cursors are rejected", async () => {
    const [a] = await openDoc(f.instructor.cookie);
    const [b] = await openDoc(f.student.cookie);
    b.emit("update-cursor", 3, f.courseId);
    expect((await first(a, "receive-cursors"))[1].map((c) => c.username)).to.deep.equal(["doc_student"]);
    b.emit("update-cursor", null, f.courseId);
    expect((await first(a, "receive-cursors"))[1]).to.deep.equal([]);
    for (const bad of [-1, "2", 1.5]) {
      b.emit("update-cursor", bad, f.courseId);
      expect((await first(b, "document-error"))[1], String(bad)).to.equal("Invalid request");
    }
  });

  it("presence.users lists each user once, latest username, first-joined order", () => {
    presence.join("p1", "s1", { userId: "u1", username: "A" });
    presence.join("p1", "s2", { userId: "u2", username: "B" });
    presence.join("p1", "s3", { userId: "u1", username: "A2" });
    expect(presence.users("p1")).to.deep.equal([{ userId: "u1", username: "A2" }, { userId: "u2", username: "B" }]);
    presence.leave("p1", "s3");
    expect(presence.users("p1").map((u) => u.userId)).to.deep.equal(["u1", "u2"]);
    presence.leave("p1", "s1");
    presence.leave("p1", "s2");
    expect(presence.users("p1")).to.deep.equal([]);
  });

  it("presence lists a user once however many tabs they have open", async () => {
    const times = (list, name) => list.filter((u) => u.username === name).length;
    const watcher = open(f.student.cookie);
    let next = first(watcher, "active-users");
    watcher.emit("get-document", f.courseId);
    await next;
    next = first(watcher, "active-users");
    const tab1 = open(f.instructor.cookie);
    tab1.emit("get-document", f.courseId);
    await next;
    next = first(watcher, "active-users");
    const tab2 = open(f.instructor.cookie);
    tab2.emit("get-document", f.courseId);
    const users = (await next)[1];
    expect(times(users, "doc_instructor")).to.equal(1);
    expect(times(users, "doc_student")).to.equal(1);
    next = first(watcher, "active-users");
    tab2.close();
    expect(times((await next)[1], "doc_instructor")).to.equal(1);
    tab1.close();
    watcher.close();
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
