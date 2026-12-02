// Step 10 (exercises feature): members read and only staff see the hidden tests, the instructor
// writes and only to exercises of the course in the URL (H5), a missing upload is a 400 (RC1),
// the code types browsers send are accepted, and a failed create writes nothing.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import { once } from "events";
import { createServer } from "http";
import { createApp } from "../src/app.js";
import { session } from "./setup.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { ExerciseModel } from "../models/courseSchemas/exerciseSchema.js";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
const VALID = "17cb4c27783821d9764a1c2d"; // well-formed, matches no document
const E = "/api/courses/:courseId/exercises";
const f = {};
const fill = (path) => path.replace(/:(\w+)/g, (_, k) => f[k]);
const call = (who, method, path) => f[who].agent[method.toLowerCase()](fill(path));
const ok = async (req, status = 200) => {
  const res = await req;
  expect(res.status, res.text).to.equal(status);
  return res.body;
};
const count = () => ExerciseModel.countDocuments({ course: f.courseId });
// POST a python exercise; `files` maps a field to [filename, MIME type].
const post = (title, extra = {}, files = { starterCode: ["s.py", "text/x-python"], testingCode: ["t.py", "text/x-python"] }) => {
  const req = call("instructor", "POST", E).field("title", title).field("language", extra.language ?? "python");
  if (extra.moduleId) req.field("moduleId", extra.moduleId);
  for (const [field, [filename, contentType]] of Object.entries(files)) req.attach(field, Buffer.from(`# ${field}`), { filename, contentType });
  return req;
};

async function newUser(name) {
  const agent = request.agent(server);
  await ok(agent.post("/api/signup").send({ username: `ex_${name}`, email: `ex_${name}@test.com`, password: "pw123456" }), 201);
  return { agent, id: (await ok(agent.get("/api/session"))).user._id };
}
const newCourse = async (who, title) =>
  (await ok(call(who, "POST", "/api/courses").send({ title, visibility: "Public", status: "Published" }), 201))._id;

describe("exercises feature", () => {
  before(async () => {
    for (const who of ["instructor", "student", "ta", "outsider", "other"]) f[who] = await newUser(who);
    f.courseId = await newCourse("instructor", "ex_course");
    f.otherCourseId = await newCourse("other", "ex_other");
    await ok(call("student", "POST", "/api/courses/:courseId/join"));
    await CourseModel.updateOne({ _id: f.courseId }, { tas: [f.ta.id] });
    f.moduleId = (await ok(call("instructor", "POST", "/api/modules/:courseId").field("title", "ex_mod"), 201))._id;
    f.exerciseId = (await ok(post("ex_1", { moduleId: f.moduleId }), 201))._id;
  });
  after(() => server.close());

  describe("access", () => {
    it("members read; only staff get testingCode; the list has no code", async () => {
      expect(await ok(call("ta", "GET", `${E}/:exerciseId`))).to.include({ title: "ex_1", testingCode: "# testingCode" });
      const mine = await ok(call("student", "GET", `${E}/:exerciseId`));
      expect([mine.starterCode, "testingCode" in mine]).to.deep.equal(["# starterCode", false]);
      const [item] = await ok(call("student", "GET", E));
      expect(Object.keys(item)).to.have.members(["_id", "title", "description", "language"]);
    });

    for (const [who, method, path, status] of [
      ["outsider", "GET", E, 403], ["outsider", "GET", `${E}/:exerciseId`, 403],
      ["student", "PATCH", `${E}/:exerciseId`, 403], ["ta", "DELETE", `${E}/:exerciseId`, 403],
      ["other", "PATCH", `/api/courses/:otherCourseId/exercises/:exerciseId`, 404],
      ["other", "DELETE", `/api/courses/:otherCourseId/exercises/:exerciseId`, 404],
    ])
      it(`${who} ${method} ${path} -> ${status}`, async () => {
        await ok(call(who, method, path).send({ description: "ex_tampered" }), status);
        expect(await ExerciseModel.exists({ _id: f.exerciseId, description: "" })).to.not.equal(null);
      });

    it("anonymous -> 401; a missing exercise or course -> 404", async () => {
      expect((await request.agent(server).get(fill(E))).status).to.equal(401);
      expect((await ok(call("instructor", "GET", `${E}/${VALID}`), 404)).message).to.equal("Exercise not found");
      expect((await ok(call("instructor", "GET", `/api/courses/${VALID}/exercises`), 404)).message).to.equal("Course not found");
    });
  });

  describe("create", () => {
    it("adds the exercise to the course and the module", async () => {
      expect((await CourseModel.findById(f.courseId)).exercises.map(String)).to.include(f.exerciseId);
      expect((await ModuleModel.findById(f.moduleId)).activities.map((a) => String(a.content))).to.deep.equal([f.exerciseId]);
    });

    it("accepts the MIME types browsers send for code files", async () => {
      for (const type of ["text/javascript", "application/javascript", "application/octet-stream"])
        await ok(post(`ex_js_${type}`, { language: "javascript" }, { starterCode: ["s.js", type], testingCode: ["t.mjs", type] }), 201);
      await ok(post("ex_java", { language: "java" }, { starterCode: ["S.java", ""], testingCode: ["T.java", "text/x-java"] }), 201);
    });

    it("rejects bad input and writes nothing", async () => {
      const before = await count();
      const cases = [
        [call("instructor", "POST", E).send({ title: "ex_x", language: "python" }), 400, "Missing required files"],
        [post("ex_x", {}, { starterCode: ["s.py", "text/x-python"] }), 400, "Missing required files"],
        [post("ex_x", {}, { starterCode: ["s.js", "text/javascript"], testingCode: ["t.py", "text/x-python"] }), 400, "Invalid starter code file"],
        [post("ex_x", { language: "ruby" }), 400, "Invalid language"],
        [post("ex_1"), 409, "Exercise with this name already exists"],
        [post("ex_x", { moduleId: VALID }), 404, "Module not found"],
        [post("ex_x", { moduleId: "bogus" }), 400, "Invalid id"],
      ];
      for (const [req, status, message] of cases) expect((await ok(req, status)).message).to.equal(message);
      expect(await count()).to.equal(before);
    });

    it("a unique {course, title} index backs the 409: a create that loses the race gets the exercise message", async () => {
      const taken = "Exercise with this name already exists";
      await ExerciseModel.createIndexes();
      const copy = { course: f.courseId, title: "ex_1", language: "python", starterCode: "s", testingCode: "t" };
      expect((await ExerciseModel.create(copy).catch((e) => e)).code).to.equal(11000);
      const res = await Promise.all([post("ex_race"), post("ex_race")]);
      expect(res.map((r) => r.status).sort()).to.deep.equal([201, 409]);
      expect(res.find((r) => r.status === 409).body.message).to.equal(taken);
      const before = await count();
      ExerciseModel.exists = async () => null; // the index has to answer
      try {
        expect((await ok(post("ex_1"), 409)).message).to.equal(taken);
      } finally {
        delete ExerciseModel.exists;
      }
      expect(await count()).to.equal(before);
    });
  });

  describe("update and delete", () => {
    it("PATCH changes only the keys sent, can clear the description, rejects empty code", async () => {
      await ok(call("instructor", "PATCH", `${E}/:exerciseId`).send({ description: "d", starterCode: "x = 1" }));
      await ok(call("instructor", "PATCH", `${E}/:exerciseId`).send({ description: "", title: "ex_renamed" }));
      expect(await ok(call("instructor", "GET", `${E}/:exerciseId`))).to.include({ title: "ex_1", description: "", starterCode: "x = 1" });
      await ok(call("instructor", "PATCH", `${E}/:exerciseId`).send({ testingCode: " " }), 400);
    });

    it("DELETE removes the exercise from the course and its modules", async () => {
      await ok(call("instructor", "DELETE", `${E}/:exerciseId`));
      expect(await ExerciseModel.exists({ _id: f.exerciseId })).to.equal(null);
      expect((await CourseModel.findById(f.courseId)).exercises.map(String)).to.not.include(f.exerciseId);
      expect((await ModuleModel.findById(f.moduleId)).activities).to.have.length(0);
    });
  });
});
