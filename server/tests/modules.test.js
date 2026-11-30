// Step 9 (modules feature): members read, the instructor writes, the description can be cleared
// (RC7), a same-name re-upload replaces the file, deletes leave no File doc or GridFS blob, and
// the list keeps the course's `modules` order. Phase 3 step 9: the instructor reorders modules.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import mongoose from "mongoose";
import { once } from "events";
import { createServer } from "http";
import { createApp } from "../src/app.js";
import { session } from "./setup.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
const VALID = "17cb4c27783821d9764a1c2d"; // well-formed, matches no document
const M = "/api/modules";
const f = {};
const fill = (path) => path.replace(/:(\w+)/g, (_, k) => f[k]);
const call = (who, method, path) => f[who].agent[method.toLowerCase()](fill(path));
const ok = async (req, status = 200) => {
  const res = await req;
  expect(res.status, res.text).to.equal(status);
  return res.body;
};
const getModule = () => ok(call("student", "GET", `${M}/:courseId/:moduleId`));
// File docs and GridFS files/chunks left for the given modules.
async function leftovers(moduleIds) {
  const docs = await FileModel.countDocuments({ "location.refId": { $in: moduleIds } });
  const db = mongoose.connection.db;
  const blobs = await db.collection("fs.files").countDocuments({ _id: { $in: f.blobs } });
  const chunks = await db.collection("fs.chunks").countDocuments({ files_id: { $in: f.blobs } });
  return { docs, blobs, chunks };
}
const trackBlobs = async () => f.blobs.push(...(await FileModel.find({ "location.refId": f.moduleId }).distinct("fileId")));

async function newUser(name) {
  const agent = request.agent(server);
  await ok(agent.post("/api/signup").send({ username: `mod_${name}`, email: `mod_${name}@test.com`, password: "pw123456" }), 201);
  return { agent, id: (await ok(agent.get("/api/session"))).user._id };
}

describe("modules feature", () => {
  before(async () => {
    for (const who of ["instructor", "student", "ta", "outsider"]) f[who] = await newUser(who);
    f.courseId = (await ok(call("instructor", "POST", "/api/courses").send({ title: "mod_course", visibility: "Public", status: "Published" }), 201))._id;
    await ok(call("student", "POST", "/api/courses/:courseId/join"));
    await CourseModel.updateOne({ _id: f.courseId }, { tas: [f.ta.id] });
    const mod = await ok(
      call("instructor", "POST", `${M}/:courseId`).field("title", "mod_1").field("description", "d").attach("files", Buffer.from("a-v1"), "a.txt"),
      201
    );
    f.moduleId = mod._id;
    f.blobs = [];
    await trackBlobs();
  });
  after(() => server.close());

  describe("access", () => {
    for (const [who, method, path, status] of [
      ["student", "GET", "/:courseId", 200], ["ta", "GET", "/:courseId/:moduleId", 200],
      ["outsider", "GET", "/:courseId", 403], ["outsider", "GET", "/:courseId/:moduleId", 403],
      ["student", "POST", "/:courseId", 403], ["ta", "PATCH", "/:courseId/:moduleId", 403],
      ["student", "PATCH", "/editFiles/:courseId/:moduleId", 403], ["outsider", "DELETE", "/:courseId", 403],
    ])
      it(`${who} ${method} ${path} -> ${status}`, async () => {
        await ok(call(who, method, M + path).send({ title: "mod_tampered" }), status);
        expect(await ModuleModel.countDocuments({ course: f.courseId })).to.equal(1);
      });

    it("anonymous -> 401; a missing module or course -> 404", async () => {
      expect((await request.agent(server).get(fill(`${M}/:courseId`))).status).to.equal(401);
      expect((await ok(call("instructor", "GET", `${M}/:courseId/${VALID}`), 404)).message).to.equal("Module not found");
      expect((await ok(call("instructor", "GET", `${M}/${VALID}`), 404)).message).to.equal("Course not found");
    });
  });

  describe("writes", () => {
    it("create: the file is listed as a DTO; a missing title -> 400, a taken one -> 409", async () => {
      const mod = await getModule();
      expect([mod.title, mod.description, mod.files.map((x) => x.filename)]).to.deep.equal(["mod_1", "d", ["a.txt"]]);
      expect(mod.files[0].url).to.equal(`/api/files/${mod.files[0]._id}`);
      expect((await ok(call("instructor", "POST", `${M}/:courseId`).field("title", " "), 400)).message).to.equal("Missing module title");
      await ok(call("instructor", "POST", `${M}/:courseId`).field("title", "mod_1"), 409);
    });

    it("PATCH changes only the keys sent and can clear the description", async () => {
      await ok(call("instructor", "PATCH", `${M}/:courseId/:moduleId`).send({ description: "" }));
      expect(await getModule()).to.include({ title: "mod_1", description: "" });
      await ok(call("instructor", "PATCH", `${M}/:courseId/:moduleId`).send({ title: "" }), 400);
    });

    it("re-uploading a name replaces that file and keeps the rest of the batch", async () => {
      const editFiles = `${M}/editFiles/:courseId/:moduleId`;
      const [old] = (await getModule()).files;
      await ok(call("instructor", "PATCH", editFiles).attach("files", Buffer.from("b"), "b.txt").attach("files", Buffer.from("a-v2"), "a.txt"));
      await trackBlobs();
      const files = Object.fromEntries((await getModule()).files.map((x) => [x.filename, x]));
      expect(Object.keys(files)).to.have.members(["a.txt", "b.txt"]);
      expect((await call("student", "GET", files["a.txt"].url).buffer(true)).text).to.equal("a-v2");
      expect(await FileModel.exists({ _id: old._id })).to.equal(null);
      await ok(call("instructor", "PATCH", editFiles), 400);
    });

    it("deleting a file, then the module, leaves no File doc or GridFS blob", async () => {
      const [file] = (await getModule()).files;
      await ok(call("instructor", "DELETE", `${M}/editFiles/:courseId/:moduleId/${file._id}`));
      expect(await FileModel.exists({ _id: file._id })).to.equal(null);
      await ok(call("instructor", "DELETE", `${M}/:courseId/:moduleId`));
      expect(await leftovers([f.moduleId])).to.deep.equal({ docs: 0, blobs: 0, chunks: 0 });
      expect((await CourseModel.findById(f.courseId)).modules).to.have.length(0);
    });

    it("reorder: the instructor only, with exactly the course's module ids; both lists follow", async () => {
      const ids = [];
      for (const title of ["mod_x", "mod_y", "mod_z"]) ids.push((await ok(call("instructor", "POST", `${M}/:courseId`).field("title", title), 201))._id);
      const order = (who, moduleIds) => call(who, "PATCH", `${M}/:courseId/order`).send({ moduleIds });
      const titles = async (who) => (await ok(call(who, "GET", `${M}/:courseId`))).map((m) => m.title);
      const wanted = [ids[2], ids[0], ids[1]];
      expect((await request.agent(server).patch(fill(`${M}/:courseId/order`)).send({ moduleIds: wanted })).status).to.equal(401);
      for (const who of ["outsider", "student", "ta"]) await ok(order(who, wanted), 403);
      for (const bad of [ids.slice(1), [...ids, VALID], [ids[0], ids[0], ids[1]], [ids[0], ids[1], VALID], ["abc"], undefined])
        await ok(order("instructor", bad), 400);
      expect(await titles("student")).to.deep.equal(["mod_x", "mod_y", "mod_z"]);
      expect((await ok(order("instructor", wanted))).map((m) => m.title)).to.deep.equal(["mod_z", "mod_x", "mod_y"]);
      for (const who of ["student", "ta", "instructor"]) expect(await titles(who)).to.deep.equal(["mod_z", "mod_x", "mod_y"]);
      expect((await ok(call("student", "GET", "/api/courses/:courseId"))).modules.map((m) => m.title)).to.deep.equal(["mod_z", "mod_x", "mod_y"]);
      await ok(call("instructor", "DELETE", `${M}/:courseId`));
    });

    it("the list keeps the course's module order; DELETE all leaves nothing", async () => {
      const ids = [];
      for (const title of ["mod_a", "mod_b", "mod_c"])
        ids.push((await ok(call("instructor", "POST", `${M}/:courseId`).field("title", title).attach("files", Buffer.from(title), "x.txt"), 201))._id);
      f.blobs.push(...(await FileModel.find({ "location.refId": { $in: ids } }).distinct("fileId")));
      await CourseModel.updateOne({ _id: f.courseId }, { modules: [ids[2], ids[0], ids[1]] });
      expect((await ok(call("student", "GET", `${M}/:courseId`))).map((m) => m.title)).to.deep.equal(["mod_c", "mod_a", "mod_b"]);
      await ok(call("instructor", "DELETE", `${M}/:courseId`));
      expect(await leftovers(ids)).to.deep.equal({ docs: 0, blobs: 0, chunks: 0 });
      expect([await ModuleModel.countDocuments({ course: f.courseId }), (await CourseModel.findById(f.courseId)).modules]).to.deep.equal([0, []]);
    });
  });
});
