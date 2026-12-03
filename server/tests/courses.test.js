// Courses: 401/403 per caller, the Public+Published summary for non-members, PUT ignores
// status/instructor/students, populated members carry no hashes or (for students) emails, joins
// only into Published courses, and delete leaves no child documents. The instructor adds and
// removes students and TAs by email, TAs list their courses under My Courses, and TAs cannot
// write course details, status, content or members. Only a student may leave a course; their
// work stays, and they may rejoin. Last, the end-to-end course flow from the original test.js.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import mongoose from "mongoose";
import { once } from "events";
import { createServer } from "http";
import { spawn } from "child_process";
import { createApp } from "../src/app.js";
import { client, failOnce, session } from "./setup.js";
import { limits, resetStorageCache } from "../src/lib/quotas.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { AnnouncementModel } from "../models/courseSchemas/announcementSchema.js";
import { AssignmentModel } from "../models/courseSchemas/assignmentSchema.js";
import { ExerciseModel } from "../models/courseSchemas/exerciseSchema.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";
import { GradeModel } from "../models/courseSchemas/gradeSchema.js";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";
import { DocumentModel } from "../models/documentSchema.js";
import { UserModel } from "../models/userSchema.js";

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
const f = {};
const as = (who) => (who === "anon" ? request.execute(server).keepOpen() : f[who].agent);
const fill = (path) => path.replace(/:(\w+)/g, (_, k) => f[k]?.id ?? f[k]);
// Expects `status`, or any 2xx when omitted; returns the body.
const ok = async (req, status) => {
  const res = await req;
  if (status) expect(res.status, res.text).to.equal(status);
  else expect(res.status, res.text).to.be.within(200, 299);
  return res.body;
};
const keysDeep = (v) => (v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => [k, ...keysDeep(x)]) : []);
const leaked = (body, keys) => keysDeep(body).filter((k) => keys.includes(k));
const TITLE_TAKEN = "Course with this title already exists";

async function newUser(name) {
  const agent = request.agent(server);
  await ok(agent.post("/api/signup").send({ username: `crs_${name}`, email: `crs_${name}@test.com`, password: "pw123456" }), 201);
  return { agent, id: (await ok(agent.get("/api/session"))).user._id };
}
const newCourse = async (title, visibility = "Public", status = "Published") =>
  (await ok(f.instructor.agent.post("/api/courses").send({ title: `crs_${title}`, visibility, status }), 201))._id;

describe("courses feature", () => {
  before(async () => {
    for (const who of ["instructor", "student", "ta", "outsider"]) f[who] = await newUser(who);
    f.open = await newCourse("open");
    f.private = await newCourse("private", "Private");
    f.draft = await newCourse("draft", "Public", "Draft");
    f.archived = await newCourse("archived", "Public", "Archived");
    await ok(f.student.agent.post(`/api/courses/${f.open}/join`));
    await ok(f.instructor.agent.post(`/api/courses/${f.open}/members`).send({ email: "crs_ta@test.com", role: "ta" }), 201);
  });
  after(() => server.close());

  describe("access", () => {
    for (const [who, method, path, status] of [
      ["anon", "PUT", "/:open", 401], ["anon", "PUT", "/status/:open", 401], ["anon", "DELETE", "/:open", 401],
      ["student", "PUT", "/:open", 403], ["student", "PUT", "/status/:open", 403], ["student", "DELETE", "/:open", 403],
      ["outsider", "POST", "/:open/members", 403], ["outsider", "DELETE", "/:open/members/:student", 403],
      ["anon", "GET", "/:private", 401], ["outsider", "GET", "/:private", 403], ["outsider", "GET", "/:draft", 403],
    ])
      it(`${who} ${method} ${path} -> ${status}`, async () => {
        const res = await as(who)[method.toLowerCase()](fill(`/api/courses${path}`)).send({ status: "Archived", email: "crs_outsider@test.com", role: "ta" });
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

    it("GET /:id carries the caller's role", async () => {
      for (const [who, role] of [["anon", null], ["outsider", null], ["student", "student"], ["ta", "ta"], ["instructor", "instructor"]])
        expect((await ok(as(who).get(`/api/courses/${f.open}`))).role, who).to.equal(role);
    });

    it("students see no member lists or emails; staff (the grading roster) see member emails, never hashes", async () => {
      const student = await ok(as("student").get(`/api/courses/${f.open}`));
      expect(student).to.include.keys("modules", "announcements", "assignments");
      expect(leaked(student, ["students", "tas", "email", "hash"])).to.be.empty;
      for (const who of ["instructor", "ta"]) {
        const staff = await ok(as(who).get(`/api/courses/${f.open}`));
        expect(staff.students, who).to.deep.equal([{ _id: f.student.id, username: "crs_student", email: "crs_student@test.com" }]);
        expect(leaked(staff, ["hash", "savedCode"])).to.be.empty;
      }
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

    for (const [what, prerequisites, message] of [
      ["11 prerequisites", Array(11).fill("x"), "A course has at most 10 prerequisites."],
      ["a 31-character prerequisite", ["x".repeat(31)], "A prerequisite is at most 30 characters."],
      ["a blank prerequisite", ["   "], "A prerequisite cannot be empty."],
    ])
      it(`create or PUT with ${what} -> 400`, async () => {
        const title = `crs_pre_${what}`;
        const create = await ok(as("outsider").post("/api/courses").send({ title, visibility: "Public", prerequisites }), 400);
        expect(create.message).to.equal(message);
        expect(await CourseModel.exists({ title })).to.equal(null);
        const before = [...(await CourseModel.findById(f.open)).prerequisites];
        expect((await ok(as("instructor").put(`/api/courses/${f.open}`).send({ prerequisites }), 400)).message).to.equal(message);
        expect([...(await CourseModel.findById(f.open)).prerequisites]).to.deep.equal(before);
      });

    it("create keeps 10 trimmed prerequisites of up to 30 characters", async () => {
      const prerequisites = [" Python ", "x".repeat(30), ...Array.from({ length: 8 }, (_, i) => `p${i}`)];
      const body = await ok(as("outsider").post("/api/courses").send({ title: "crs_pre10", visibility: "Public", prerequisites }), 201);
      expect(body.prerequisites).to.have.length(10);
      expect(body.prerequisites[0]).to.equal("Python");
    });

    it("PUT can clear the end date while a start date is set", async () => {
      const put = (body) => ok(as("instructor").put(`/api/courses/${f.open}`).send(body), 200);
      await put({ startDate: "2026-12-01", endDate: "2026-12-20" });
      expect((await put({ endDate: "" })).endDate).to.equal(null);
    });

    it("titles are per instructor: other instructors' hidden titles are no oracle and cannot be squatted", async () => {
      const id = (await ok(as("outsider").post("/api/courses").send({ title: "crs_probe", visibility: "Private" }), 201))._id;
      for (const title of ["crs_private", "crs_draft"]) await ok(as("outsider").put(`/api/courses/${id}`).send({ title }), 200);
      await ok(as("outsider").post("/api/courses").send({ title: "crs_probe2", visibility: "Private" }), 201);
      expect((await ok(as("outsider").put(`/api/courses/${id}`).send({ title: "crs_probe2" }), 400)).message).to.equal(TITLE_TAKEN);
      for (const who of ["outsider", "instructor"])
        await ok(as(who).post("/api/courses").send({ title: "crs_squat", visibility: "Private" }), 201);
      expect(await CourseModel.countDocuments({ title: "crs_squat" })).to.equal(2);
    });

    it("a unique index backs the title rule: a create or rename that loses the race gets the pre-check's 400", async () => {
      await CourseModel.createIndexes();
      expect((await CourseModel.create({ title: "crs_open", visibility: "Public", instructor: f.instructor.id }).catch((e) => e)).code).to.equal(11000);
      const res = await Promise.all([1, 2].map(() => as("instructor").post("/api/courses").send({ title: "crs_race", visibility: "Private" })));
      expect(res.map((r) => r.status).sort()).to.deep.equal([201, 400]);
      expect(res.find((r) => r.status === 400).body.message).to.equal(TITLE_TAKEN);
      expect(await CourseModel.countDocuments({ title: "crs_race" })).to.equal(1);
      expect(await DocumentModel.countDocuments({ course: res.find((r) => r.status === 201).body._id })).to.equal(1);
      CourseModel.exists = async () => null; // the index has to answer
      try {
        expect((await ok(as("instructor").post("/api/courses").send({ title: "crs_open", visibility: "Public" }), 400)).message).to.equal(TITLE_TAKEN);
        expect((await ok(as("instructor").put(`/api/courses/${f.private}`).send({ title: "crs_open" }), 400)).message).to.equal(TITLE_TAKEN);
      } finally {
        delete CourseModel.exists;
      }
      expect((await CourseModel.findById(f.private)).title).to.equal("crs_private");
      await ok(as("instructor").post("/api/courses").send({ title: "CRS_OPEN", visibility: "Private" }), 201);
    });

    it("create removes the course again when its document cannot be stored", async () => {
      const body = { title: "crs_atomic", visibility: "Private" };
      DocumentModel.create = () => Promise.reject(new Error("insert failed"));
      try {
        await ok(as("instructor").post("/api/courses").send(body), 500);
      } finally {
        delete DocumentModel.create;
      }
      expect(await CourseModel.countDocuments({ title: "crs_atomic" })).to.equal(0);
      const { _id } = await ok(as("instructor").post("/api/courses").send(body), 201);
      expect(await DocumentModel.exists({ _id })).to.not.equal(null);
    });

    it("PUT with both dates blank clears both", async () => {
      const put = (body) => ok(as("instructor").put(`/api/courses/${f.open}`).send(body), 200);
      await put({ startDate: "2026-12-01", endDate: "2026-12-20" });
      const course = await put({ startDate: "", endDate: "" });
      expect(course.startDate).to.equal(null);
      expect(course.endDate).to.equal(null);
    });


    it("a TA joining their own course -> 409", () => ok(as("ta").post(`/api/courses/${f.open}/join`), 409));

    for (const course of ["draft", "archived"])
      it(`joining the ${course} course -> 400`, async () => {
        await ok(as("outsider").post(`/api/courses/${f[course]}/join`), 400);
        expect((await CourseModel.findById(f[course])).students).to.be.empty;
      });
  });

  describe("members and TAs", () => {
    const members = (id = f.open) => `/api/courses/${id}/members`;
    const add = (who, email, role = "student", id = f.open) => as(who).post(members(id)).send({ email, role });
    const remove = (who, userId, id = f.open) => as(who).delete(`${members(id)}/${userId}`);
    const roster = async () => {
      const { students, tas } = await CourseModel.findById(f.open);
      return [students.map(String), tas.map(String)];
    };
    const ROSTER = () => [[f.student.id], [f.ta.id]];
    const roleIn = async (who, id = f.open) => (await ok(as(who).get(`/api/courses/${id}`))).role;
    before(async () => {
      f.extra = await newUser("extra");
    });

    for (const [who, status] of [["anon", 401], ["outsider", 403], ["student", 403], ["ta", 403]])
      it(`${who} cannot add or remove members -> ${status}`, async () => {
        await ok(add(who, "crs_extra@test.com", "ta"), status);
        await ok(remove(who, f.student.id), status);
        expect(await roster()).to.deep.equal(ROSTER());
      });

    it("the instructor adds a TA by email in any case, then removes them", async () => {
      const body = await ok(add("instructor", " CRS_Extra@Test.COM ", "ta"), 201);
      expect(body.tas.map((u) => [u._id, u.email])).to.deep.equal([[f.ta.id, "crs_ta@test.com"], [f.extra.id, "crs_extra@test.com"]]);
      expect(leaked(body, ["hash", "savedCode"])).to.be.empty;
      expect(await roleIn("extra")).to.equal("ta");
      expect((await ok(remove("instructor", f.extra.id))).tas.map((u) => u._id)).to.deep.equal([f.ta.id]);
      expect(await roleIn("extra")).to.equal(null);
    });

    for (const [what, email, role, status] of [
      ["an unknown email", "crs_nobody@test.com", "student", 404],
      ["a student as a TA", "crs_student@test.com", "ta", 409],
      ["a TA as a student", "crs_ta@test.com", "student", 409],
      ["the instructor", "crs_instructor@test.com", "ta", 409],
      ["an unknown role", "crs_extra@test.com", "instructor", 400],
      ["an operator for the email", { $ne: null }, "student", 400],
    ])
      it(`adding ${what} -> ${status}`, async () => {
        await ok(add("instructor", email, role), status);
        expect(await roster()).to.deep.equal(ROSTER());
      });

    it("removing the instructor -> 400, a non-member -> 404", async () => {
      await ok(remove("instructor", f.instructor.id), 400);
      await ok(remove("instructor", f.outsider.id), 404);
      expect(await roleIn("instructor")).to.equal("instructor");
    });

    const lists = async (id) => {
      const { students, tas } = await CourseModel.findById(id);
      return [students.map(String), tas.map(String)];
    };

    it("a join between the check and the write of addMember -> 409, one role", async () => {
      const id = await newCourse("race_add");
      const x = await newUser("race_add");
      UserModel.findOne = async function (...args) { // runs after loadCourse, before the check
        delete UserModel.findOne;
        await CourseModel.updateOne({ _id: id }, { $addToSet: { students: x.id } });
        return UserModel.findOne(...args);
      };
      try {
        await ok(add("instructor", "crs_race_add@test.com", "ta", id), 409);
      } finally {
        delete UserModel.findOne;
      }
      expect(await lists(id)).to.deep.equal([[x.id], []]);
    });

    it("a TA add between loadCourse and the write of joinCourse -> 409, one role", async () => {
      const id = await newCourse("race_join");
      f.racer = await newUser("race_join");
      CourseModel.findById = async function (...args) { // loadCourse's read, then the concurrent add
        delete CourseModel.findById;
        const course = await CourseModel.findById(...args);
        await CourseModel.updateOne({ _id: id }, { $addToSet: { tas: f.racer.id } });
        return course;
      };
      try {
        await ok(f.racer.agent.post(`/api/courses/${id}/join`), 409);
      } finally {
        delete CourseModel.findById;
      }
      expect(await lists(id)).to.deep.equal([[], [f.racer.id]]);
      expect(await roleIn("racer", id)).to.equal("ta");
    });

    it("a parallel TA add and join leave the user in exactly one list", async () => {
      const x = await newUser("race_both");
      for (let i = 0; i < 5; i++) {
        const id = await newCourse(`race_both_${i}`);
        const res = await Promise.all([add("instructor", "crs_race_both@test.com", "ta", id), x.agent.post(`/api/courses/${id}/join`)]);
        expect(res.filter((r) => r.status >= 300).map((r) => r.status)).to.deep.equal([409]);
        expect((await lists(id)).flat()).to.deep.equal([x.id]);
      }
    });

    it("removing a user who is in both lists clears both", async () => {
      const id = await newCourse("dup_roles");
      await CourseModel.updateOne({ _id: id }, { $addToSet: { students: f.extra.id, tas: f.extra.id } });
      await ok(remove("instructor", f.extra.id, id));
      expect(await lists(id)).to.deep.equal([[], []]);
      expect(await roleIn("extra", id)).to.equal(null);
    });

    it("removing a student keeps their submissions", async () => {
      const id = await newCourse("leaver");
      await ok(add("instructor", "crs_extra@test.com", "student", id), 201);
      const asg = await ok(f.instructor.agent.post(`/api/assignments/${id}`).send({ title: "a", total: 10 }));
      await ok(f.extra.agent.post(`/api/assignments/submit/${id}/${asg._id}`).field("submissionComments", "s"), 201);
      await ok(remove("instructor", f.extra.id, id));
      expect([await roleIn("extra", id), await GradeModel.countDocuments({ course: id, student: f.extra.id })]).to.deep.equal([null, 1]);
    });

    it("My Courses lists taught and assisted courses with the role; the public list hides them", async () => {
      expect((await ok(as("ta").get("/api/courses/managing"))).map((c) => [c._id, c.role])).to.deep.equal([[f.open, "ta"]]);
      expect([...new Set((await ok(as("instructor").get("/api/courses/managing"))).map((c) => c.role))]).to.deep.equal(["instructor"]);
      expect(await ok(as("ta").get("/api/courses/enrolled"))).to.deep.equal([]);
      for (const [who, listed] of [["ta", false], ["student", false], ["outsider", true]])
        expect((await ok(as(who).get("/api/courses/public"))).map((c) => c._id).includes(f.open), who).to.equal(listed);
    });

    for (const [method, path] of [
      ["PUT", "/api/courses/:open"], ["PUT", "/api/courses/status/:open"], ["DELETE", "/api/courses/:open"],
      ["POST", "/api/modules/:open"], ["POST", "/api/assignments/:open"], ["POST", "/api/courses/:open/exercises"],
    ])
      it(`a TA cannot ${method} ${path} -> 403`, async () => {
        const body = { title: "crs_by_ta", status: "Archived", total: 10, language: "python" };
        await ok(as("ta")[method.toLowerCase()](fill(path)).send(body), 403);
        const course = await CourseModel.findById(f.open);
        expect([course.title, course.status, course.modules.length, course.assignments.length]).to.deep.equal(["crs_open", "Published", 0, 0]);
      });
  });

  describe("leave", () => {
    const leave = (who, id) => as(who).post(`/api/courses/${id}/leave`);
    before(async () => {
      f.leaving = await newCourse("leaving");
      f.leaver = await newUser("leaver");
      await ok(f.leaver.agent.post(`/api/courses/${f.leaving}/join`));
      await ok(f.instructor.agent.post(`/api/courses/${f.leaving}/members`).send({ email: "crs_ta@test.com", role: "ta" }), 201);
    });
    const roles = async () => {
      const course = await CourseModel.findById(f.leaving);
      return [course.instructor, course.tas, course.students].map((x) => String(x));
    };

    for (const [who, status, message] of [
      ["anon", 401, "Unauthorized: Please sign in."],
      ["outsider", 403, "You do not have access to this course"],
      ["ta", 403, "A TA cannot leave a course; ask the instructor to remove you."],
      ["instructor", 403, "The instructor cannot leave their own course."],
    ])
      it(`${who} -> ${status}`, async () => {
        const before = await roles();
        expect((await ok(leave(who, f.leaving), status)).message).to.equal(message);
        expect(await roles()).to.deep.equal(before);
      });

    it("a student leaves (their submissions stay), loses access, and may rejoin", async () => {
      const asg = await ok(f.instructor.agent.post(`/api/assignments/${f.leaving}`).send({ title: "a", total: 10 }));
      await ok(f.leaver.agent.post(`/api/assignments/submit/${f.leaving}/${asg._id}`).field("submissionComments", "s"), 201);
      await ok(leave("leaver", f.leaving), 204);
      await ok(leave("leaver", f.leaving), 403);
      const kept = { course: f.leaving, student: f.leaver.id };
      expect(await GradeModel.countDocuments(kept)).to.equal(1);
      expect((await ok(as("leaver").get(`/api/courses/${f.leaving}`))).role).to.equal(null);
      expect(await ok(as("leaver").get("/api/courses/enrolled"))).to.deep.equal([]);
      await ok(f.leaver.agent.post(`/api/courses/${f.leaving}/join`));
      expect((await ok(as("leaver").get(`/api/courses/${f.leaving}`))).role).to.equal("student");
    });

    it("a bad id -> 400, a missing course -> 404", async () => {
      await ok(leave("student", "abc"), 400);
      await ok(leave("student", "17cb4c27783821d9764a1c2d"), 404);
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

    it("a failed blob or File delete keeps the course and its children; a retry leaves nothing", async () => {
      f.retry = await newUser("retry");
      const ins = f.retry.agent;
      const chunks = function () {
        return this.collectionName === "fs.chunks";
      };
      for (const [obj, method, match] of [[mongoose.mongo.Collection.prototype, "deleteMany", chunks], [FileModel, "deleteMany", 1]]) {
        const id = (await ok(ins.post("/api/courses").send({ title: `crs_retry_${method}_${match === 1}`, visibility: "Private" }), 201))._id;
        const mod = await ok(ins.post(`/api/modules/${id}`).field("title", "m").attach("files", Buffer.from("m"), "m.txt"));
        const asg = await ok(ins.post(`/api/assignments/${id}`).field("title", "a").field("total", "10").attach("files", Buffer.from("a"), "a.txt"));
        const files = await FileModel.find({ "location.refId": { $in: [mod._id, asg._id] } }).lean();
        const count = () => Promise.all([
          ...[AssignmentModel, ModuleModel].map((M) => M.countDocuments({ course: id })),
          FileModel.countDocuments({ _id: { $in: files.map((x) => x._id) } }),
          mongoose.connection.db.collection("fs.chunks").countDocuments({ files_id: { $in: files.map((x) => x.fileId) } }),
          CourseModel.countDocuments({ _id: id }),
        ]);
        await failOnce(obj, method, () => ok(ins.delete(`/api/courses/${id}`), 500), match);
        expect((await count()).filter((_, i) => i !== 3), method).to.deep.equal([1, 1, 2, 1]);
        await ok(ins.delete(`/api/courses/${id}`), 204);
        expect(await count(), method).to.deep.equal([0, 0, 0, 0, 0]);
      }
    });
  });

  describe("quotas", () => {
    it(`a user teaches at most ${limits.maxOwnedCourses} courses`, async () => {
      f.quota = await newUser("quota");
      for (let i = 0; i < limits.maxOwnedCourses; i++) await CourseModel.create({ title: `crs_quota_${i}`, visibility: "Private", instructor: f.quota.id });
      const docs = await DocumentModel.countDocuments();
      const res = await ok(f.quota.agent.post("/api/courses").send({ title: "crs_quota_over", visibility: "Private" }), 403);
      expect(res.message).to.equal(`You can teach at most ${limits.maxOwnedCourses} courses. Delete one before creating another.`);
      expect([await CourseModel.countDocuments({ instructor: f.quota.id }), await DocumentModel.countDocuments()]).to.deep.equal([limits.maxOwnedCourses, docs]);
    });

    it("a user creates at most 10 courses an hour", async () => {
      f.rate = await newUser("rate");
      for (let i = 0; i < 10; i++) {
        const { _id } = await ok(f.rate.agent.post("/api/courses").send({ title: `crs_rate_${i}`, visibility: "Private" }), 201);
        await ok(f.rate.agent.delete(`/api/courses/${_id}`), 204);
      }
      const res = await ok(f.rate.agent.post("/api/courses").send({ title: "crs_rate_over", visibility: "Private" }), 429);
      expect(res.message).to.equal("Too many new courses, try again later");
    });

    it("while storage is nearly full, growth is refused with 507 and sign-in still works", async () => {
      const saved = limits.storageSoftLimitBytes;
      try {
        limits.storageSoftLimitBytes = 1;
        resetStorageCache();
        const res = await ok(f.outsider.agent.post("/api/courses").send({ title: "crs_full", visibility: "Private" }), 507);
        expect(res.message).to.equal("Storage is almost full. Try again later.");
        await ok(f.instructor.agent.post(`/api/modules/${f.open}`).field("title", "crs_full").attach("files", Buffer.from("x"), "x.txt"), 507);
        await ok(f.instructor.agent.post(`/api/modules/${f.open}`).field("title", "crs_full"), 507);
        await ok(request.agent(server).post("/api/signin").send({ email: "crs_outsider@test.com", password: "pw123456" }), 200);
        expect(await CourseModel.exists({ title: "crs_full" })).to.equal(null);
      } finally {
        limits.storageSoftLimitBytes = saved;
        resetStorageCache();
      }
    });
  });

  // Order-dependent, as in the old test.js: user1 creates title1-3 (and "title?"), user2 joins.
  describe("legacy course flow", () => {
    const C = "/api/courses";
    const VALID = "17cb4c27783821d9764a1c2d"; // well-formed, matches no document
    const SIGN_IN = "Unauthorized: Please sign in.";
    const NOT_MEMBER = "This user is not a member of this course.";
    const REFUSED = "You cannot join this course as you are already enrolled or you are the instructor.";
    const fails = async (req, status, message) => expect((await ok(req, status)).message).to.equal(message);
    const managing = async () => (await ok(as("user1").get(`${C}/managing`), 200)).map((c) => c._id);
    const course = async (i) => (await managing())[i];
    const course1 = async () => (await ok(as("anon").get(`${C}/public`), 200)).find((c) => c.title === "title1")._id;
    const add = (who, id, email = "crs_user2@test.com") => as(who).post(`${C}/${id}/members`).send({ email, role: "student" });
    const remove = (who, id, userId = f.user2.id) => as(who).delete(`${C}/${id}/members/${userId}`);
    before(async () => {
      for (const who of ["user1", "user2"]) f[who] = await newUser(who);
    });

    it("user create course", async () => {
      for (const [n, visibility] of [[1, "Public"], [2, "Private"], [3, "Public"]])
        await ok(as("user1").post(C).send({ title: `title${n}`, description: `description${n}`, visibility, status: "Published" }), 201);
    });
    it("user create course fail duplicate title", () =>
      fails(as("user1").post(C).send({ title: "title1", description: "description1", visibility: "Public" }), 400, "Course with this title already exists"));
    it("user create course no description", () => ok(as("user1").post(C).send({ title: "title?", visibility: "Public" }), 201));
    it("user create course fail unauthorized", () => fails(as("anon").post(C).send({ title: "title?", visibility: "Public" }), 401, SIGN_IN));

    it("get user1 courses", async () => expect(await managing()).to.have.length(4).and.not.include(undefined));
    it("get user2 with zero courses", async () => expect(await ok(as("user2").get(`${C}/managing`))).to.deep.equal([]));
    it("get user courses fail unauthorized", () => fails(as("anon").get(`${C}/managing`), 401, SIGN_IN));

    it("update user1 courses", async () => ok(as("user1").put(`${C}/${await course(0)}`).send({ visibility: "Public" }), 200));
    it("update non existent course fail", () => fails(as("user1").put(`${C}/${VALID}`).send({ visibility: "Public" }), 404, "Course not found"));

    it("user get public courses", async () => expect(await ok(as("user1").get(`${C}/public`), 200)).to.be.an("array"));
    it("unregistered user get public courses", async () => expect(await ok(as("anon").get(`${C}/public`), 200)).to.be.an("array"));
    it("user get nonexistent course", () => fails(as("user1").get(`${C}/${VALID}`), 404, "Course not found"));

    it("user delete course3", async () => {
      const id = await course(2);
      await ok(as("user1").delete(`${C}/${id}`), 204);
      await fails(as("user1").get(`${C}/${id}`), 404, "Course not found");
    });
    it("user delete non existent course", () => fails(as("user1").delete(`${C}/${VALID}`), 404, "Course not found"));
    it("unauthorized user delete course", async () => fails(as("anon").delete(`${C}/${await course(0)}`), 401, SIGN_IN));

    it("user1 add user2 to course1", async () =>
      expect((await ok(add("user1", await course(0)), 201)).students[0]._id).to.equal(f.user2.id));
    it("user1 add user2 to course1 fail duplicate", async () =>
      fails(add("user1", await course(0)), 409, "This user already has a role in this course."));
    it("user1 add user2 to non existent course fail", () => fails(add("user1", VALID), 404, "Course not found"));
    it("unauthorized user add user2 to course fail", async () => fails(add("anon", await course(0)), 401, SIGN_IN));
    it("user1 add non existent user to course fail", async () =>
      fails(add("user1", await course(0), "crs_nobody@test.com"), 404, "No user with this email."));

    it("user1 remove user2 from course1", async () =>
      expect((await ok(remove("user1", await course(0)), 200)).students).to.deep.equal([]));
    it("user1 remove user2 from course1 fail not enrolled", async () => fails(remove("user1", await course(0)), 404, NOT_MEMBER));
    it("user1 remove user2 from non existent course fail", () => fails(remove("user1", VALID), 404, "Course not found"));
    it("unauthorized user remove user2 from course fail", async () => fails(remove("anon", await course(0)), 401, SIGN_IN));
    it("user1 remove non existent user from course fail", async () => fails(remove("user1", await course(0), VALID), 404, NOT_MEMBER));

    it("user2 join public course1: the student view, no member ids", async () => {
      const { course: joined } = await ok(as("user2").post(`${C}/${await course1()}/join`), 200);
      expect(joined).to.include({ title: "title1", role: "student" }).and.not.have.any.keys("students", "tas");
      expect((await CourseModel.findById(joined._id)).students.map(String)).to.deep.equal([f.user2.id]);
    });
    it("user2 join public course1 fail already enrolled", async () => fails(as("user2").post(`${C}/${await course1()}/join`), 409, REFUSED));
    it("user1 join public course1 fail is instructor", async () => fails(as("user1").post(`${C}/${await course1()}/join`), 409, REFUSED));
    it("unauthorized user join public course1 fail", async () =>
      fails(as("anon").post(`${C}/${await course1()}/join`), 401, "Unauthorized: Please sign in to join a course."));
    it("user2 join non existent course fail", () => fails(as("user2").post(`${C}/${VALID}/join`), 404, "Course not found."));
    it("user2 join private course2 fail", async () =>
      fails(as("user2").post(`${C}/${await course(1)}/join`), 400, "This course is not public and cannot be joined directly."));

    it("user2 get enrolled courses", async () => expect(await ok(as("user2").get(`${C}/enrolled`), 200)).to.be.an("array").with.length(1));
    it("user1 get enrolled courses", async () => expect(await ok(as("user1").get(`${C}/enrolled`))).to.deep.equal([]));
    it("unauthorized user get enrolled courses fail", () => fails(as("anon").get(`${C}/enrolled`), 401, SIGN_IN));

    it("each course automatically creates one and only one document", async () => {
      const ids = (await managing()).sort();
      const docs = await DocumentModel.find({ course: { $in: ids } }, "course").sort({ _id: 1 }).lean();
      expect(docs.map((d) => [d._id, String(d.course)])).to.deep.equal(ids.map((id) => [id, id]));
    });
  });
});

describe("migrate-unique-titles script", function () {
  this.timeout(20000);
  const uri = new URL(process.env.MONGO_URI_TEST);
  uri.pathname += "_migrate_titles";
  const db = client.db(uri.pathname.slice(1));
  const migrate = async () => {
    const child = spawn(process.execPath, ["scripts/migrate-unique-titles.js"], {
      cwd: new URL("..", import.meta.url),
      env: { ...process.env, NODE_ENV: "test", MONGO_URI_TEST: uri.href },
    });
    let out = "";
    child.stdout.on("data", (chunk) => (out += chunk));
    const [code] = await once(child, "close");
    return [code, out.trim().split("\n").pop()];
  };
  const [a, b] = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
  const titles = async (name, owner) =>
    (await db.collection(name).find({ [owner]: a }).sort({ _id: 1 }).toArray()).map((x) => x.title);
  before(async () => {
    await db.collection("courses").insertMany(
      [[a, "Dup"], [a, "Dup"], [a, "Dup (2)"], [a, "Dup"], [b, "Dup"]].map(([instructor, title]) => ({ instructor, title })));
    await db.collection("modules").insertMany([[a, "A"], [a, "A"], [b, "A"]].map(([course, title]) => ({ course, title })));
  });
  after(() => db.dropDatabase());

  it("renames all but the oldest of each owner's duplicates, builds the unique indexes, and a second run renames nothing", async () => {
    expect(await migrate()).to.deep.equal([0, "Renamed 3 duplicate title(s)"]);
    expect(await titles("courses", "instructor")).to.deep.equal(["Dup", "Dup (3)", "Dup (2)", "Dup (4)"]);
    expect(await titles("modules", "course")).to.deep.equal(["A", "A (2)"]);
    expect(await db.collection("courses").countDocuments({ instructor: b, title: "Dup" })).to.equal(1);
    for (const [name, index] of [["courses", "instructor_1_title_1"], ["modules", "course_1_title_1"],
      ["assignments", "course_1_title_1"], ["exercises", "course_1_title_1"]])
      expect((await db.collection(name).indexes()).find((i) => i.name === index), name).to.include({ unique: true });
    expect(await migrate()).to.deep.equal([0, "Renamed 0 duplicate title(s)"]);
  });
});
