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
import { failOnce, session } from "./setup.js";
import { limits } from "../src/lib/quotas.js";
import { storedBytes } from "../src/features/files/files.service.js";
import { AssignmentModel } from "../models/courseSchemas/assignmentSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { ExerciseModel } from "../models/courseSchemas/exerciseSchema.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";
import { QuizAttemptModel, QuizModel } from "../models/courseSchemas/quizSchema.js";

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
// Every File doc, GridFS file and chunk in the database.
const gridCounts = () => {
  const db = mongoose.connection.db;
  return Promise.all([FileModel.countDocuments(), db.collection("fs.files").countDocuments(), db.collection("fs.chunks").countDocuments()]);
};
const newModule = async (title, file) => {
  const req = call("instructor", "POST", `${M}/:courseId`).field("title", title);
  return (await ok(file ? req.attach("files", Buffer.from(file), "k.txt") : req, 201))._id;
};
const quiz = (title, moduleId, weight) =>
  ok(call("instructor", "POST", "/api/courses/:courseId/quizzes").send({
    title, weight, moduleId, dueDate: new Date(Date.now() + 7 * 864e5).toISOString(),
    questions: [{ prompt: "p", options: ["a", "b"], correct: 0, points: 1 }],
  }), 201);
const exercise = (title, moduleId) => {
  const req = call("instructor", "POST", "/api/courses/:courseId/exercises").field("title", title).field("language", "python");
  if (moduleId) req.field("moduleId", moduleId);
  for (const name of ["starterCode", "testingCode"]) req.attach(name, Buffer.from("print(1)"), { filename: `${name}.py`, contentType: "text/x-python" });
  return ok(req, 201);
};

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
      ["student", "DELETE", "/:courseId/:moduleId", 403], ["ta", "DELETE", "/:courseId/:moduleId", 403],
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

    it("a unique {course, title} index backs the 409: a create or rename that loses the race gets the module message", async () => {
      await ModuleModel.createIndexes();
      expect((await ModuleModel.create({ course: f.courseId, title: "mod_1" }).catch((e) => e)).code).to.equal(11000);
      const res = await Promise.all([1, 2].map(() => call("instructor", "POST", `${M}/:courseId`).field("title", "mod_race")));
      expect(res.map((r) => r.status).sort()).to.deep.equal([201, 409]);
      expect(res.find((r) => r.status === 409).body.message).to.equal("Module with title 'mod_race' already exists");
      const race = res.find((r) => r.status === 201).body._id;
      ModuleModel.exists = async () => null; // the index has to answer
      try {
        const taken = "Module with title 'mod_1' already exists";
        expect((await ok(call("instructor", "POST", `${M}/:courseId`).field("title", "mod_1"), 409)).message).to.equal(taken);
        expect((await ok(call("instructor", "PATCH", `${M}/:courseId/${race}`).send({ title: "mod_1" }), 409)).message).to.equal(taken);
      } finally {
        delete ModuleModel.exists;
      }
      expect((await ModuleModel.find({ course: f.courseId }).sort({ _id: 1 })).map((m) => m.title)).to.deep.equal(["mod_1", "mod_race"]);
      await ok(call("instructor", "DELETE", `${M}/:courseId/${race}`));
    });

    it("PATCH changes only the keys sent and can clear the description", async () => {
      await ok(call("instructor", "PATCH", `${M}/:courseId/:moduleId`).send({ description: "" }));
      expect(await getModule()).to.include({ title: "mod_1", description: "" });
      await ok(call("instructor", "PATCH", `${M}/:courseId/:moduleId`).send({ title: "" }), 400);
    });

    it("more than 5 files -> 400 with the limit; another field name -> 400 Unexpected file field; nothing is stored", async () => {
      const attach = (req, n, field = "files") => {
        for (let i = 1; i <= n; i++) req.attach(field, Buffer.from(String(i)), `${i}.txt`);
        return req;
      };
      const limit = "You can upload up to 5 files at a time.";
      const docs = () => FileModel.countDocuments({ "location.refId": f.moduleId });
      const before = await docs();
      expect((await ok(attach(call("instructor", "POST", `${M}/:courseId`).field("title", "mod_six"), 6), 400)).message).to.equal(limit);
      expect(await ModuleModel.countDocuments({ course: f.courseId, title: "mod_six" })).to.equal(0);
      expect((await ok(attach(call("instructor", "PATCH", `${M}/editFiles/:courseId/:moduleId`), 6), 400)).message).to.equal(limit);
      expect((await ok(attach(call("instructor", "PATCH", `${M}/editFiles/:courseId/:moduleId`), 1, "file"), 400)).message).to.equal("Unexpected file field");
      expect(await docs()).to.equal(before);
      const five = await ok(attach(call("instructor", "POST", `${M}/:courseId`).field("title", "mod_five"), 5), 201);
      expect(five.files).to.have.length(5);
      await ok(call("instructor", "DELETE", `${M}/:courseId/${five._id}`));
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

    it("deleting a module deletes its quizzes (with attempts) and exercises; assignments and other modules' items stay", async () => {
      // Upload-limited requests (module and exercise creates) are kept few: 30 per 10 minutes.
      const [del, keep] = [await newModule("mod_del"), (f.keepId = await newModule("mod_keep"))];
      const [q1, e1, q2] = [(await quiz("mod_q1", del, 30))._id, (await exercise("mod_e1", del))._id, (await quiz("mod_q2", keep, 10))._id];
      const a1 = await AssignmentModel.create({ title: "mod_a1", course: f.courseId, total: 10 });
      await ModuleModel.updateOne({ _id: del }, { $push: { activities: { type: "Assignment", content: a1._id } } });
      await ok(call("student", "POST", `/api/courses/:courseId/quizzes/${q1}/start`), 201);
      await ok(call("instructor", "DELETE", `${M}/:courseId/${del}`));
      expect([await QuizModel.exists({ _id: q1 }), await QuizAttemptModel.countDocuments({ quiz: q1 }), await ExerciseModel.exists({ _id: e1 })])
        .to.deep.equal([null, 0, null]);
      expect([await QuizModel.exists({ _id: q2 }), await AssignmentModel.exists({ _id: a1._id })]).to.not.include(null);
      const course = await CourseModel.findById(f.courseId);
      expect([course.quizzes.map(String), course.exercises.map(String)]).to.deep.equal([[q2], []]);
      await ok(call("instructor", "GET", `/api/courses/:courseId/quizzes/${q1}`), 404);
      await quiz("mod_q3", keep, 90); // q1's weight is free again
      await exercise("mod_e1"); // and so is its exercise's title
    });

    it("DELETE all modules cascades the same way", async () => {
      const other = await newModule("mod_all");
      const items = [(await quiz("mod_all_q", other, 0))._id, (await exercise("mod_all_e", other))._id, (await quiz("mod_all_k", f.keepId, 0))._id];
      await ok(call("instructor", "DELETE", `${M}/:courseId`));
      expect([await QuizModel.countDocuments({ _id: { $in: items } }), await ExerciseModel.countDocuments({ _id: { $in: items } })]).to.deep.equal([0, 0]);
      const course = await CourseModel.findById(f.courseId);
      expect([...course.quizzes, ...course.exercises].map(String)).to.not.include.any.members(items);
    });

    it("a failed upload or link step on create leaves no module or file, and the title stays free", async () => {
      const before = await gridCounts();
      const post = () => call("instructor", "POST", `${M}/:courseId`).field("title", "mod_fail").attach("files", Buffer.from("a"), "a.txt");
      await failOnce(FileModel, "create", () => ok(post().attach("files", Buffer.from("b"), "b.txt"), 500), 2);
      await failOnce(CourseModel, "updateOne", () => ok(post(), 500));
      expect([await ModuleModel.exists({ course: f.courseId, title: "mod_fail" }), await gridCounts()]).to.deep.equal([null, before]);
      f.failId = (await ok(post(), 201))._id;
      expect((await CourseModel.findById(f.courseId)).modules.map(String)).to.include(f.failId);
    });

    it("a failed save removes the new upload; a failed blob delete keeps the File docs for a retry", async () => {
      const id = await newModule("mod_save", "v1");
      const before = await gridCounts();
      await failOnce(ModuleModel.prototype, "save", () =>
        ok(call("instructor", "PATCH", `${M}/editFiles/:courseId/${id}`).attach("files", Buffer.from("v2"), "k.txt"), 500));
      expect(await gridCounts()).to.deep.equal(before);
      const [file] = (await ok(call("student", "GET", `${M}/:courseId/${id}`))).files;
      expect((await call("student", "GET", file.url).buffer(true)).text).to.equal("v1");
      f.blobs.push(...(await FileModel.find({ "location.refId": id }).distinct("fileId")));
      const chunks = function () {
        return this.collectionName === "fs.chunks";
      };
      await failOnce(mongoose.mongo.Collection.prototype, "deleteMany", () => ok(call("instructor", "DELETE", `${M}/:courseId/${id}`), 500), chunks);
      expect(await FileModel.countDocuments({ "location.refId": id })).to.equal(1);
      await ok(call("instructor", "DELETE", `${M}/:courseId/${id}`));
      expect(await leftovers([id])).to.deep.equal({ docs: 0, blobs: 0, chunks: 0 });
    });

    it("an upload past the user's storage quota or the course's module cap is refused before anything is stored", async () => {
      const saved = { ...limits };
      try {
        limits.userUploadBytes = (await storedBytes(await FileModel.find({ uploadedBy: f.instructor.id }, "fileId"))) + 10;
        const before = await gridCounts();
        const add = () => call("instructor", "PATCH", `${M}/editFiles/:courseId/${f.failId}`).attach("files", Buffer.from("123456"), "q1.txt");
        expect((await ok(add().attach("files", Buffer.from("123456"), "q2.txt"), 403)).message).to.match(/^This upload would exceed your .* MB storage quota/);
        expect(await gridCounts()).to.deep.equal(before);
        await ok(add());
        limits.maxModulesPerCourse = await ModuleModel.countDocuments({ course: f.courseId });
        const message = `A course can have at most ${limits.maxModulesPerCourse} modules.`;
        const res = await ok(call("instructor", "POST", `${M}/:courseId`).field("title", "mod_over").attach("files", Buffer.from("x"), "x.txt"), 403);
        expect([res.message, await ModuleModel.exists({ title: "mod_over" })]).to.deep.equal([message, null]);
      } finally {
        Object.assign(limits, saved);
      }
    });
  });
});
