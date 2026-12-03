// Deadlines: a signed-in caller reads the assignments and quizzes due in the next `days` days
// (default 14, at most 60) in their courses, by due date, each with their role there.
// As a student, plus work due in the last week they have not handed in, with a status: not
// started, submitted, late (past due, nothing handed in) or graded (only once the mark is visible);
// only the caller's own work counts. As staff, upcoming work only, linked to the staff pages.
// Courses they are not in never show. GET /to-grade: per assignment in the courses they teach or
// assist in, the handed-in submissions without a mark (and how many were late), newest due first.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import { once } from "events";
import { createServer } from "http";
import { createApp } from "../src/app.js";
import { session } from "./setup.js";
import { AssignmentModel } from "../models/courseSchemas/assignmentSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { GradeModel } from "../models/courseSchemas/gradeSchema.js";
import { QuizAttemptModel, QuizModel } from "../models/courseSchemas/quizSchema.js";

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
const DAY = 864e5;
const f = {};
const ok = async (req, status = 200) => {
  const res = await req;
  expect(res.status, res.text).to.equal(status);
  return res.body;
};
const get = (who, query = "", status = 200) =>
  ok((who === "anon" ? request.agent(server) : f[who].agent).get(`/api/deadlines${query}`), status);
const titles = (list) => list.map((d) => d.title);
const own = (list) => list.filter((d) => d.role === "student");
const inDays = (days) => (days === null ? null : new Date(Date.now() + days * DAY));

async function newUser(name) {
  const agent = request.agent(server);
  await ok(agent.post("/api/signup").send({ username: `dl_${name}`, email: `dl_${name}@test.com`, password: "pw123456" }), 201);
  f[name] = { agent, id: (await ok(agent.get("/api/session"))).user._id };
}
async function newCourse(owner, title, students = [], tas = []) {
  const { _id } = await ok(f[owner].agent.post("/api/courses").send({ title, visibility: "Public", status: "Published" }), 201);
  await CourseModel.updateOne({ _id }, { students: students.map((s) => f[s].id), tas: tas.map((t) => f[t].id) });
  return _id;
}
const assignment = (course, title, dueIn, released = false) =>
  AssignmentModel.create({ course, title, total: 10, released, dueDate: inDays(dueIn) });
const grade = (a, who, fields) =>
  GradeModel.create({ assignment: a._id, course: a.course, student: f[who].id, submissionDate: new Date(), feedbackDate: new Date(), ...fields });
const quiz = (title, dueIn, released = false) =>
  QuizModel.create({ course: f.course, title, released, dueDate: inDays(dueIn), questions: [{ prompt: "p", options: ["a", "b"], correct: 0, points: 1 }] });
const attempt = (q, who, submitted = true) =>
  QuizAttemptModel.create({ quiz: q._id, course: f.course, student: f[who].id, startedAt: new Date(), submittedAt: submitted ? new Date() : null, answers: [0], score: submitted ? 1 : null });

describe("deadlines feature", () => {
  before(async () => {
    for (const who of ["instructor", "ta", "alice", "bob", "outsider", "busy"]) await newUser(who);
    f.course = await newCourse("instructor", "dl_course", ["alice", "bob"], ["ta"]);
    // Courses alice teaches, assists in, or is not in: on her list as staff, or not at all.
    for (const [owner, title, students, tas] of [
      ["alice", "dl_taught", ["bob"], []], ["instructor", "dl_assisted", ["bob"], ["alice"]], ["outsider", "dl_elsewhere", ["bob"], []],
    ]) f[title] = await assignment(await newCourse(owner, title, students, tas), `${title}_a`, 1);
    await grade(f.dl_taught, "bob", { submissionComments: "bob's" });

    const soon = await assignment(f.course, "dl_soon", 1);
    await grade(soon, "bob", { submissionComments: "bob's" }); // never changes alice's status
    const sub = await assignment(f.course, "dl_sub", 2);
    await grade(sub, "alice", { submissionComments: "mine" });
    await grade(sub, "bob", {}); // no work handed in: nothing to grade, and bob has not started
    await grade(await assignment(f.course, "dl_hidden", 3), "alice", { mark: 9, submissionComments: "mine" });
    await grade(await assignment(f.course, "dl_graded", 4, true), "alice", { mark: 7, submissionComments: "mine" });
    await grade(await assignment(f.course, "dl_overdue", -2), "bob", { submissionComments: "bob's" });
    await grade(await assignment(f.course, "dl_handed_late", -1), "alice", { submissionComments: "mine", late: true });
    await assignment(f.course, "dl_old", -8);
    const pile = await assignment(f.course, "dl_pile", -3);
    await grade(pile, "alice", { submissionComments: "mine", late: true });
    await grade(pile, "bob", { submissionComments: "bob's" });
    // More assignments with work to grade than the list shows.
    const many = await newCourse("busy", "dl_many", ["bob"]);
    for (let i = 0; i < 21; i++) await grade(await assignment(many, `dl_many_${i}`, -i), "bob", { submissionComments: "bob's" });
    await assignment(f.course, "dl_far", 20);
    await assignment(f.course, "dl_undated", null);
    await attempt(await quiz("dl_quiz_hidden", 5), "alice");
    await attempt(await quiz("dl_quiz_released", 6, true), "alice");
    const open = await quiz("dl_quiz_open", 1.5);
    await attempt(open, "bob");
    await attempt(open, "alice", false); // started, not submitted
  });
  after(() => server.close());

  describe("access", () => {
    it("anon -> 401", () => get("anon", "", 401));
    it("non-member -> 200 without the course's work", async () => {
      expect(titles(await get("outsider"))).to.deep.equal(["dl_elsewhere_a"]);
      expect(await get("outsider", `?course=${f.course}`)).to.deep.equal([]);
    });
    for (const who of ["ta", "instructor"])
      it(`${who} -> 200 with the course's work as staff, none of it as a student`, async () => {
        const list = await get(who, `?course=${f.course}`);
        expect(list).to.not.be.empty;
        expect(own(list)).to.deep.equal([]);
      });
    it("student -> 200 with their work", async () => expect(await get("alice")).to.not.be.empty);

    it("days must be 1..60 and course an id", async () => {
      for (const query of ["?days=0", "?days=61", "?days=abc", "?course=abc"]) await get("alice", query, 400);
      expect((await get("alice", "?days=1.5", 400)).message).to.equal("days is a whole number.");
    });
  });

  describe("student deadlines", () => {
    it("lists the window and unsubmitted overdue work by due date, each with its status", async () => {
      const list = own(await get("alice"));
      expect(list.map((d) => [d.title, d.kind, d.status])).to.deep.equal([
        ["dl_overdue", "assignment", "late"],
        ["dl_soon", "assignment", "not started"],
        ["dl_quiz_open", "quiz", "not started"],
        ["dl_sub", "assignment", "submitted"],
        ["dl_hidden", "assignment", "submitted"],
        ["dl_graded", "assignment", "graded"],
        ["dl_quiz_hidden", "quiz", "submitted"],
        ["dl_quiz_released", "quiz", "graded"],
      ]);
      expect(list[2]).to.have.all.keys("_id", "kind", "title", "dueDate", "course", "url", "role", "status");
      expect(list[2].course).to.deep.equal({ _id: f.course, title: "dl_course" });
      expect(list[2].url).to.equal(`/currentCourses/${f.course}/quizzes/${list[2]._id}`);
      expect(list[1].url).to.equal(`/currentCourses/${f.course}/assignments/${list[1]._id}`);
    });

    it("only the caller's own work sets the status", async () => {
      const list = await get("bob");
      const status = Object.fromEntries(list.map((d) => [d.title, d.status]));
      expect(status).to.include({ dl_soon: "submitted", dl_quiz_open: "submitted", dl_sub: "not started", dl_graded: "not started", dl_handed_late: "late" });
      expect(status).to.not.have.any.keys("dl_overdue");
      expect(titles(list)).to.include.members(["dl_taught_a", "dl_assisted_a", "dl_elsewhere_a"]);
    });

    it("days widens the window; course narrows it to one course", async () => {
      expect(titles(await get("alice", "?days=30"))).to.include("dl_far");
      expect(titles(own(await get("alice", "?days=1")))).to.deep.equal(["dl_overdue", "dl_soon"]);
      const inCourse = titles(await get("bob", `?course=${f.course}`));
      for (const t of ["dl_taught_a", "dl_assisted_a", "dl_elsewhere_a"]) expect(inCourse).to.not.include(t);
    });
  });

  describe("staff deadlines", () => {
    it("lists upcoming work in the courses they teach or assist in, linked to the staff pages, without a status", async () => {
      const list = await get("ta");
      expect(titles(list)).to.deep.equal(["dl_soon", "dl_quiz_open", "dl_sub", "dl_hidden", "dl_graded", "dl_quiz_hidden", "dl_quiz_released"]);
      expect(list.every((d) => d.role === "ta")).to.equal(true);
      expect(list[1]).to.have.all.keys("_id", "kind", "title", "dueDate", "course", "url", "role");
      expect(list[0].url).to.equal(`/manageCourses/${f.course}/assignments/${list[0]._id}`);
      expect(list[1].url).to.equal(`/manageCourses/${f.course}/quizzes/${list[1]._id}`);
      const instructor = await get("instructor");
      expect(instructor.find((d) => d.title === "dl_assisted_a").role).to.equal("instructor");
      expect(titles(await get("ta", "?days=1"))).to.deep.equal(["dl_soon"]);
    });

    it("gives each course the caller's role in it", async () => {
      const roles = Object.fromEntries((await get("alice")).map((d) => [d.title, d.role]));
      expect(roles).to.include({ dl_taught_a: "instructor", dl_assisted_a: "ta", dl_soon: "student" });
      expect(roles).to.not.have.any.keys("dl_elsewhere_a");
    });
  });

  describe("to grade", () => {
    const toGrade = (who, status = 200) => ok((who === "anon" ? request.agent(server) : f[who].agent).get("/api/deadlines/to-grade"), status);
    const counts = (list) => list.map((a) => [a.title, a.ungraded, a.late]);

    it("anon -> 401", () => toGrade("anon", 401));
    for (const who of ["bob", "outsider"])
      it(`${who} (no submissions in a course they teach) -> []`, async () => expect(await toGrade(who)).to.deep.equal([]));

    it("counts the submissions without a mark per assignment, newest due first, late ones flagged", async () => {
      const list = await toGrade("instructor");
      expect(counts(list)).to.deep.equal([
        ["dl_sub", 1, 0], ["dl_soon", 1, 0], ["dl_handed_late", 1, 1], ["dl_overdue", 1, 0], ["dl_pile", 2, 1],
      ]);
      expect(list[0]).to.have.all.keys("_id", "title", "dueDate", "course", "url", "role", "ungraded", "late");
      expect(list[0]).to.include({ role: "instructor", url: `/manageCourses/${f.course}/assignments/${list[0]._id}` });
      expect(list[0].course).to.deep.equal({ _id: f.course, title: "dl_course" });
      expect((await toGrade("ta")).map((a) => a.role)).to.deep.equal(Array(5).fill("ta"));
    });

    it("only covers the courses the caller teaches or assists in", async () => {
      expect((await toGrade("alice")).map((a) => [a.title, a.role, a.ungraded])).to.deep.equal([["dl_taught_a", "instructor", 1]]);
    });

    it("drops a submission once it is graded", async () => {
      await GradeModel.updateOne({ assignment: f.dl_taught._id }, { mark: 8 });
      expect(await toGrade("alice")).to.deep.equal([]);
    });

    it("shows at most 20 assignments", async () => {
      const list = await toGrade("busy");
      expect(list).to.have.length(20);
      expect(list[0].title).to.equal("dl_many_0");
    });
  });
});
