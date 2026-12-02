// Step 12 (document sockets): only signed-in course members open a course document (C4), the id is
// validated ({$ne: null}), bad input answers document-error and never crashes (H10), and signout
// disconnects that browser session's sockets only. Own server with Socket.IO attached.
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

  it("signout disconnects that session's sockets only", async () => {
    const other = request.agent(server);
    const res = await other.post("/api/signin").send({ email: "doc_instructor@test.com", password: "pw123456" });
    const [mine] = await openDoc(f.instructor.cookie);
    const [theirs] = await openDoc(res.headers["set-cookie"][0].split(";")[0]);
    const dropped = first(mine, "disconnect");
    await f.instructor.agent.get("/api/signout");
    expect((await dropped)[1]).to.equal("io server disconnect");
    expect(theirs.connected).to.equal(true);
  });

  it("the REST /api/documents routes are gone", async () => {
    for (const method of ["post", "delete"]) expect((await f.student.agent[method](`/api/documents/${f.courseId}`)).status).to.equal(404);
  });
});
