// Step 5 (courses feature): 401/403 per caller, the Public+Published summary for non-members,
// PUT ignores status/instructor/students (C1, H9), safe populates (C2), joins only into
// Published courses, and delete leaves no child documents. Own server: test.js closes the shared one.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import mongoose from "mongoose";
import { once } from "events";
import { createServer } from "http";
import { createApp } from "../src/app.js";
import { session } from "./setup.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { AnnouncementModel } from "../models/courseSchemas/announcementSchema.js";
import { AssignmentModel } from "../models/courseSchemas/assignmentSchema.js";
import { ExerciseModel } from "../models/courseSchemas/exerciseSchema.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";
import { GradeModel } from "../models/courseSchemas/gradeSchema.js";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";
import { DocumentModel } from "../models/documentSchema.js";

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
const f = {};
const as = (who) => (who === "anon" ? request.execute(server).keepOpen() : f[who].agent);
const fill = (path) => path.replace(/:(\w+)/g, (_, k) => f[k]);
// Expects `status`, or any 2xx when omitted; returns the body.
const ok = async (req, status) => {
  const res = await req;
  if (status) expect(res.status, res.text).to.equal(status);
  else expect(res.status, res.text).to.be.within(200, 299);
  return res.body;
};
const keysDeep = (v) => (v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => [k, ...keysDeep(x)]) : []);
const leaked = (body, keys) => keysDeep(body).filter((k) => keys.includes(k));

async function newUser(name) {
  const agent = request.agent(server);
  await ok(agent.post("/api/signup").send({ username: `crs_${name}`, email: `crs_${name}@test.com`, password: "pw123456" }), 201);
  return { agent, id: (await ok(agent.get("/api/session"))).user._id };
}
const newCourse = async (title, visibility = "Public", status = "Published") =>
  (await ok(f.instructor.agent.post("/api/courses").send({ title: `crs_${title}`, visibility, status }), 201))._id;

describe("courses feature", () => {
  before(async () => {
    for (const who of ["instructor", "student", "outsider"]) f[who] = await newUser(who);
    f.open = await newCourse("open");
    f.private = await newCourse("private", "Private");
    f.draft = await newCourse("draft", "Public", "Draft");
    f.archived = await newCourse("archived", "Public", "Archived");
    await ok(f.student.agent.post(`/api/courses/${f.open}/join`));
  });
  after(() => server.close());

  describe("access", () => {
    for (const [who, method, path, status] of [
      ["anon", "PUT", "/:open", 401], ["anon", "PUT", "/status/:open", 401], ["anon", "DELETE", "/:open", 401],
      ["student", "PUT", "/:open", 403], ["student", "PUT", "/status/:open", 403], ["student", "DELETE", "/:open", 403],
      ["outsider", "POST", "/:open/students", 403], ["outsider", "DELETE", "/:open/students", 403],
      ["anon", "GET", "/:private", 401], ["outsider", "GET", "/:private", 403], ["outsider", "GET", "/:draft", 403],
    ])
      it(`${who} ${method} ${path} -> ${status}`, async () => {
        const res = await as(who)[method.toLowerCase()](fill(`/api/courses${path}`)).send({ status: "Archived", studentId: f.outsider.id });
        expect(res.status, res.text).to.equal(status);
        expect((await CourseModel.findById(f.open)).status).to.equal("Published");
      });

    it("non-members get a summary of a Public+Published course: no members, content or emails", async () => {
      for (const who of ["anon", "outsider"]) {
        const body = await ok(as(who).get(`/api/courses/${f.open}`));
        expect(body).to.include({ _id: f.open, title: "crs_open" });
        expect(body.instructor).to.have.all.keys("_id", "username", "profilePicture");
        expect(body).to.not.have.any.keys("students", "tas", "modules", "assignments", "announcements");
      }
      const list = await ok(as("anon").get("/api/courses/public"));
      expect(list.map((c) => c._id)).to.include(f.open);
      expect(leaked(list, ["students", "tas", "modules", "email"])).to.be.empty;
    });

    it("students see no member lists or emails; the instructor sees member emails, never hashes", async () => {
      const student = await ok(as("student").get(`/api/courses/${f.open}`));
      expect(student).to.include.keys("modules", "announcements", "assignments");
      expect(leaked(student, ["students", "tas", "email", "hash"])).to.be.empty;
      const staff = await ok(as("instructor").get(`/api/courses/${f.open}`));
      expect(staff.students).to.deep.equal([{ _id: f.student.id, username: "crs_student", email: "crs_student@test.com" }]);
      expect(leaked(staff, ["hash", "savedCode"])).to.be.empty;
    });
  });

  describe("writes", () => {
    it("create ignores instructor/students and defaults description to an empty string", async () => {
      const body = await ok(as("outsider").post("/api/courses").send({ title: "crs_own", visibility: "Public", students: [f.student.id], instructor: f.student.id }), 201);
      expect(body).to.include({ instructor: f.outsider.id, description: "" });
      expect(body.students).to.deep.equal([]);
      expect(await DocumentModel.exists({ _id: body._id }), "course document").to.not.equal(null);
    });

    it("PUT updates only course fields: status, instructor and a stale students list are ignored", async () => {
      const body = { title: "crs_open", description: "new", difficulty: "", price: "", startDate: "", status: "Draft", instructor: f.outsider.id, students: [] };
      expect(await ok(as("instructor").put(`/api/courses/${f.open}`).send(body))).to.include({ description: "new", price: 0 });
      const course = await CourseModel.findById(f.open);
      expect([course.status, String(course.instructor), course.students.map(String)]).to.deep.equal(["Published", f.instructor.id, [f.student.id]]);
    });

    for (const [what, body] of [
      ["endDate before startDate", { startDate: "2026-12-20", endDate: "2026-12-05" }],
      ["a title another course has", { title: "crs_private" }],
      ["an unknown visibility", { visibility: "Hidden" }],
    ])
      it(`PUT with ${what} -> 400`, () => ok(as("instructor").put(`/api/courses/${f.open}`).send(body), 400));

    it("the instructor cannot add themself as a student", () =>
      ok(as("instructor").post(`/api/courses/${f.open}/students`).send({ studentId: f.instructor.id }), 400));

    for (const course of ["draft", "archived"])
      it(`joining the ${course} course -> 400`, async () => {
        await ok(as("outsider").post(`/api/courses/${f[course]}/join`), 400);
        expect((await CourseModel.findById(f[course])).students).to.be.empty;
      });
  });

  describe("delete", () => {
    it("removes the course and every child document, File record and GridFS blob", async () => {
      const ins = f.instructor.agent;
      const id = await newCourse("doomed");
      await ok(f.student.agent.post(`/api/courses/${id}/join`));
      await ok(ins.post(`/api/modules/${id}`).field("title", "m").attach("files", Buffer.from("m"), "m.txt"));
      const asg = await ok(ins.post(`/api/assignments/${id}`).field("title", "a").field("total", "10").attach("files", Buffer.from("a"), "a.txt"));
      await ok(f.student.agent.post(`/api/assignments/submit/${id}/${asg._id}`).field("submissionComments", "s").attach("files", Buffer.from("s"), "s.txt"));
      await ok(ins.post(`/api/announcements/${id}`).send({ title: "n", content: "c" }));
      const code = (name) => [Buffer.from("print(1)"), { filename: name, contentType: "text/x-python-script" }];
      await ok(ins.post(`/api/courses/${id}/exercises`).field("title", "e").field("language", "python")
        .attach("starterCode", ...code("s.py")).attach("testingCode", ...code("t.py")));

      const refIds = (await Promise.all([AssignmentModel, GradeModel, ModuleModel].map((M) => M.find({ course: id }).distinct("_id")))).flat();
      const files = await FileModel.find({ "location.refId": { $in: refIds } }).lean();
      const [fileIds, blobIds] = [files.map((x) => x._id), files.map((x) => x.fileId)];
      const fs = (name, key) => mongoose.connection.db.collection(`fs.${name}`).countDocuments({ [key]: { $in: blobIds } });
      const count = () => Promise.all([
        ...[AnnouncementModel, AssignmentModel, ExerciseModel, GradeModel, ModuleModel].map((M) => M.countDocuments({ course: id })),
        FileModel.countDocuments({ _id: { $in: fileIds } }), fs("files", "_id"), fs("chunks", "files_id"),
        DocumentModel.countDocuments({ _id: id }), CourseModel.countDocuments({ _id: id }),
      ]);
      expect(await count(), "control: one of each, three files").to.deep.equal([1, 1, 1, 1, 1, 3, 3, 3, 1, 1]);
      await ok(ins.delete(`/api/courses/${id}`), 204);
      expect(await count()).to.deep.equal([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    });
  });
});
