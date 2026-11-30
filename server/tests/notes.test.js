// Phase 3 step 7 (personal study notes): every course member keeps private notes per course. Only
// the owner lists, renames, deletes and opens (socket) a note, and only while still a member;
// everyone else gets the same 404 / document-error as for a missing note. The course document
// stays open to every member. Deleting the course deletes its notes. Own server with Socket.IO.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import { once } from "events";
import { createServer } from "http";
import { Server } from "socket.io";
import { io as connect } from "socket.io-client";
import { createApp } from "../src/app.js";
import { attachSockets } from "../src/features/documents/documents.socket.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { DocumentModel } from "../models/documentSchema.js";
import { session } from "./setup.js";

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
let io; // attached in before(): attachSockets keeps the last Server for signout, which documents.test.js tests
const f = {};
const clients = [];
const MISSING = "5f0000000000000000000000";

const ok = async (req, status = 200) => {
  const res = await req;
  expect(res.status, res.text).to.equal(status);
  return res.body;
};
const as = (who) => (who === "anon" ? request.agent(server) : f[who].agent);
const notesOf = (who, status = 200) => ok(as(who).get(`/api/courses/${f.course}/notes`), status);
const newNote = (who, body = {}, status = 201) => ok(as(who).post(`/api/courses/${f.course}/notes`).send(body), status);

async function newUser(name) {
  const agent = request.agent(server);
  const res = await agent.post("/api/signup").send({ username: `nt_${name}`, email: `nt_${name}@test.com`, password: "pw123456" });
  expect(res.status, res.text).to.equal(201);
  f[name] = { agent, cookie: res.headers["set-cookie"][0].split(";")[0], id: (await ok(agent.get("/api/session"))).user._id };
}
// Resolves with [event, payload] for the first of load-document / document-error on a fresh socket.
async function openDoc(who, id) {
  const s = connect(`http://127.0.0.1:${server.address().port}`, {
    transports: ["websocket"], reconnection: false, forceNew: true, extraHeaders: { cookie: f[who].cookie },
  });
  clients.push(s);
  s.emit("get-document", id);
  return new Promise((resolve) => ["load-document", "document-error"].forEach((ev) => s.once(ev, (a) => resolve([ev, a]))));
}

describe("notes feature", () => {
  before(async () => {
    io = new Server(server);
    attachSockets(io, session);
    for (const who of ["instructor", "ta", "alice", "bob", "outsider"]) await newUser(who);
    f.course = (await ok(f.instructor.agent.post("/api/courses").send({ title: "nt_course", visibility: "Public", status: "Published" }), 201))._id;
    await CourseModel.updateOne({ _id: f.course }, { students: [f.alice.id, f.bob.id], tas: [f.ta.id] });
    f.note = (await newNote("alice", { title: "  Week 1  " }))._id;
  });
  after(() => {
    clients.forEach((s) => s.close());
    io.close();
  });

  describe("list and create", () => {
    it("anon -> 401, non-member -> 403", async () => {
      for (const [who, status] of [["anon", 401], ["outsider", 403]]) {
        await notesOf(who, status);
        await newNote(who, {}, status);
      }
    });

    it("every member creates notes (default title) and lists only their own, newest first", async () => {
      for (const who of ["bob", "ta", "instructor"]) expect(await newNote(who)).to.have.keys("_id", "title", "updatedAt");
      const second = await newNote("alice", { title: "" });
      expect(second.title).to.equal("Untitled note");
      const mine = await notesOf("alice");
      expect(mine.map((n) => [n._id, n.title])).to.deep.equal([[second._id, "Untitled note"], [f.note, "Week 1"]]);
      expect(mine[0]).to.have.keys("_id", "title", "updatedAt");
      for (const who of ["bob", "ta", "instructor"]) expect((await notesOf(who)).map((n) => n.title)).to.deep.equal(["Untitled note"]);
    });

    it("rejects a title that is too long or not text", async () => {
      for (const title of ["x".repeat(201), 5]) await newNote("alice", { title }, 400);
    });
  });

  describe("rename and delete", () => {
    it("only the owner renames; everyone else gets 404, like a missing note or the course document", async () => {
      await ok(as("anon").patch(`/api/notes/${f.note}`).send({ title: "x" }), 401);
      for (const who of ["bob", "ta", "instructor", "outsider"]) await ok(as(who).patch(`/api/notes/${f.note}`).send({ title: "x" }), 404);
      for (const id of [MISSING, f.course]) await ok(as("alice").patch(`/api/notes/${id}`).send({ title: "x" }), 404);
      await ok(as("alice").patch(`/api/notes/${f.note}`).send({ title: " " }), 400);
      expect(await ok(as("alice").patch(`/api/notes/${f.note}`).send({ title: "Week one" }))).to.include({ _id: f.note, title: "Week one" });
    });

    it("only the owner deletes", async () => {
      const { _id } = await newNote("alice", { title: "scratch" });
      await ok(as("anon").delete(`/api/notes/${_id}`), 401);
      for (const who of ["bob", "ta", "instructor", "outsider"]) await ok(as(who).delete(`/api/notes/${_id}`), 404);
      await ok(as("instructor").delete(`/api/notes/${f.course}`), 404);
      await ok(as("alice").delete(`/api/notes/${_id}`), 204);
      expect(await DocumentModel.exists({ _id })).to.equal(null);
      expect((await openDoc("alice", _id))[0]).to.equal("document-error");
    });
  });

  describe("document socket", () => {
    it("the owner opens their note; other members, outsiders and missing ids get document-error", async () => {
      const [ev, doc] = await openDoc("alice", f.note);
      expect(ev).to.equal("load-document");
      expect(doc).to.include({ _id: f.note, kind: "note", course: f.course, role: "student", title: "Week one" });
      for (const who of ["bob", "ta", "instructor", "outsider"]) expect((await openDoc(who, f.note))[0], who).to.equal("document-error");
      expect(await openDoc("alice", MISSING)).to.deep.equal(["document-error", "You do not have access to this document"]);
    });

    it("the course document still opens for every member", async () => {
      for (const who of ["alice", "ta", "instructor"]) {
        const [ev, doc] = await openDoc(who, f.course);
        expect([ev, doc.kind, doc.course], who).to.deep.equal(["load-document", "course", f.course]);
      }
    });
  });

  // Last: these remove alice from the course, then the course itself.
  describe("membership end and course delete", () => {
    it("an owner who is no longer a member loses their notes (kept, but closed)", async () => {
      await ok(f.instructor.agent.delete(`/api/courses/${f.course}/members/${f.alice.id}`), 200);
      await notesOf("alice", 403);
      await newNote("alice", {}, 403);
      await ok(as("alice").patch(`/api/notes/${f.note}`).send({ title: "x" }), 404);
      await ok(as("alice").delete(`/api/notes/${f.note}`), 404);
      expect((await openDoc("alice", f.note))[0]).to.equal("document-error");
      expect(await DocumentModel.exists({ _id: f.note })).to.not.equal(null);
    });

    it("deleting the course deletes the course document and every note", async () => {
      expect(await DocumentModel.countDocuments({ course: f.course }), "control").to.equal(6);
      await ok(f.instructor.agent.delete(`/api/courses/${f.course}`), 204);
      expect(await DocumentModel.countDocuments({ course: f.course })).to.equal(0);
    });
  });
});
