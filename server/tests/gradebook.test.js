// Phase 3 step 3 (gradebook): staff read every enrolled student's marks per graded item with two
// totals over all marks and over released ones; a student reads only their own released marks.
// currentGrade = percent over the counted graded items' weight (null when none weigh anything),
// finalSoFar = points out of 100 (missing work adds 0); weight-0 items are listed and count for
// nothing. The CSV export defuses spreadsheet formulas. Step 9: former students with any entry
// follow as withdrawn rows (JSON flag, CSV Status column).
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
const VALID = "17cb4c27783821d9764a1c2d"; // well-formed, matches no document
const DAY = 864e5;
const f = {};
const as = (who) => (who === "anon" ? request.agent(server) : f[who].agent);
const ok = async (req, status = 200) => {
  const res = await req;
  expect(res.status, res.text).to.equal(status);
  return res;
};
const book = (who, status, query = "") => ok(as(who).get(`/api/courses/${f.courseId}/gradebook${query}`), status);
const mine = (who, status) => ok(as(who).get(`/api/courses/${f.courseId}/grades/me`), status);

async function newUser(key, username = `gb_${key}`) {
  const agent = request.agent(server);
  await ok(agent.post("/api/signup").send({ username, email: `gb_${key}@test.com`, password: "pw123456" }), 201);
  f[key] = { agent, id: (await ok(agent.get("/api/session"))).body.user._id };
}
const assignment = (title, total, weight, dueIn, released) =>
  AssignmentModel.create({ course: f.courseId, title, total, weight, released, dueDate: new Date(Date.now() + dueIn * DAY) });
const grade = (a, who, fields) =>
  GradeModel.create({ assignment: a._id, course: f.courseId, student: f[who].id, submissionDate: new Date(), feedbackDate: new Date(), ...fields });

describe("gradebook feature", () => {
  before(async () => {
    for (const who of ["instructor", "ta", "alice", "bob", "outsider"]) await newUser(who);
    await newUser("carol", '=HYPERLINK("http://x","gb")');
    f.courseId = (await ok(as("instructor").post("/api/courses").send({ title: "gb_course", visibility: "Public", status: "Published" }), 201)).body._id;
    for (const who of ["alice", "bob", "carol"]) await ok(as(who).post(`/api/courses/${f.courseId}/join`));
    await CourseModel.updateOne({ _id: f.courseId }, { tas: [f.ta.id] });
    // By due date: a1 released, a2 not released, a3 weight 0, a4 not due yet.
    const a4 = await assignment("gb_a4", 50, 20, 7, true);
    const a1 = await assignment("gb_a1", 10, 40, -3, true);
    const a2 = await assignment("gb_a2", 20, 30, -2, false);
    const a3 = await assignment('+SUM(1,2) "q"', 5, 0, -1, true);
    f.items = [a1, a2, a3, a4].map((a) => String(a._id));
    await grade(a1, "alice", { mark: 8, late: true, submissionComments: "mine", feedbackComments: [{ comment: "gb_good" }] });
    await grade(a2, "alice", { mark: 10, submissionComments: "mine", feedbackComments: [{ comment: "gb_hidden" }] });
    await grade(a3, "alice", { mark: 5, submissionComments: "mine" });
    await grade(a2, "bob", { submissionComments: "mine" }); // submitted, not graded
    await grade(a3, "bob", { mark: 0, submissionComments: "mine" });
    await grade(a4, "bob", { mark: 50, late: true }); // graded without a submission, so never late
    await grade(a3, "carol", { mark: 5, submissionComments: "mine" });
  });
  after(() => server.close());

  describe("access", () => {
    for (const [who, status] of [["anon", 401], ["outsider", 403], ["alice", 403], ["ta", 200], ["instructor", 200]]) {
      it(`gradebook: ${who} -> ${status}`, () => book(who, status));
      it(`gradebook csv: ${who} -> ${status}`, () => book(who, status, "?format=csv"));
    }
    for (const [who, status] of [["anon", 401], ["outsider", 403], ["ta", 403], ["instructor", 403], ["alice", 200]])
      it(`grades/me: ${who} -> ${status}`, () => mine(who, status));

    it("a bad id -> 400, a missing course -> 404, an unknown format -> 400", async () => {
      await ok(as("instructor").get("/api/courses/abc/gradebook"), 400);
      await ok(as("instructor").get(`/api/courses/${VALID}/gradebook`), 404);
      await ok(as("alice").get(`/api/courses/${VALID}/grades/me`), 404);
      await book("instructor", 400, "?format=xml");
    });
  });

  describe("staff gradebook", () => {
    it("lists every item by due date, weight 0 included, and every enrolled student by name", async () => {
      const { body } = await book("instructor");
      expect(body.items.map((i) => [String(i._id), i.kind, i.weight, i.released])).to.deep.equal([
        [f.items[0], "assignment", 40, true], [f.items[1], "assignment", 30, false],
        [f.items[2], "assignment", 0, true], [f.items[3], "assignment", 20, true],
      ]);
      expect(body.students.map((s) => s.username)).to.deep.equal(['=HYPERLINK("http://x","gb")', "gb_alice", "gb_bob"]);
      expect((await book("ta")).body).to.deep.equal(body);
    });

    it("cells: marks before release, ungraded, missing past due, open, late only with a submission", async () => {
      const [, alice, bob] = (await book("instructor")).body.students;
      const cells = (s) => s.cells.map((c) => [c.status, c.mark, c.late, c.submitted]);
      expect(cells(alice)).to.deep.equal([["graded", 8, true, true], ["graded", 10, false, true], ["graded", 5, false, true], ["open", null, false, false]]);
      expect(cells(bob)).to.deep.equal([["missing", null, false, false], ["submitted", null, false, true], ["graded", 0, false, true], ["graded", 50, false, false]]);
    });

    it("totals over all marks and over released marks; weight 0 and ungraded work count for nothing", async () => {
      const [carol, alice, bob] = (await book("instructor")).body.students;
      // alice: 8/10 x 40 + 10/20 x 30 = 47 points over weight 70; released: 32 over 40.
      expect(alice.totals.currentGrade).to.be.closeTo(67.142857, 1e-6);
      expect(alice.totals.finalSoFar).to.be.closeTo(47, 1e-9);
      expect(alice.studentTotals).to.deep.equal({ currentGrade: 80, finalSoFar: 32 });
      // bob: a1 missing and a2 ungraded add nothing; 50/50 x 20.
      expect([bob.totals, bob.studentTotals]).to.deep.equal([{ currentGrade: 100, finalSoFar: 20 }, { currentGrade: 100, finalSoFar: 20 }]);
      // carol: only a weight-0 mark, so no current grade.
      expect([carol.totals, carol.studentTotals]).to.deep.equal([{ currentGrade: null, finalSoFar: 0 }, { currentGrade: null, finalSoFar: 0 }]);
    });

    it("CSV: an attachment with quoted fields and formulas defused", async () => {
      const res = await book("instructor", 200, "?format=csv");
      expect(res.headers["content-type"]).to.match(/^text\/csv/);
      expect(res.headers["content-disposition"]).to.equal(`attachment; filename=gradebook-${f.courseId}.csv`);
      expect(res.headers["access-control-expose-headers"], "the client may read the file name").to.equal("Content-Disposition");
      expect(res.text.split("\r\n")).to.deep.equal([
        '"Student","Email","Status","gb_a1 (/10, 40%)","gb_a2 (/20, 30%)","\'+SUM(1,2) ""q"" (/5, 0%)","gb_a4 (/50, 20%)",' +
          '"Current grade %","Final so far /100","Student view: current grade %","Student view: final so far /100"',
        '"\'=HYPERLINK(""http://x"",""gb"")","gb_carol@test.com","Enrolled","Missing","Missing","5","","","0.00","","0.00"',
        '"gb_alice","gb_alice@test.com","Enrolled","8 (late)","10","5","","67.14","47.00","80.00","32.00"',
        '"gb_bob","gb_bob@test.com","Enrolled","Missing","Ungraded","0","50","100.00","20.00","100.00","20.00"',
        "",
      ]);
    });
  });

  describe("withdrawn students", () => {
    const rows = async () => (await book("instructor")).body.students.map((s) => [s.username, s.withdrawn, s.cells.map((c) => c.status)]);
    before(async () => {
      for (const who of ["dave", "erin", "frank"]) {
        await newUser(who);
        await ok(as(who).post(`/api/courses/${f.courseId}/join`));
      }
      const quiz = await QuizModel.create({ course: f.courseId, title: "gb_q", weight: 0, questions: [{ prompt: "?", options: ["a", "b"], correct: 0, points: 1 }] });
      await grade({ _id: f.items[0] }, "dave", { mark: 7, submissionComments: "mine" });
      await QuizAttemptModel.create({ quiz: quiz._id, course: f.courseId, student: f.erin.id, startedAt: new Date(), submittedAt: new Date(), score: 1 });
      await ok(as("dave").post(`/api/courses/${f.courseId}/leave`), 204);
      await ok(as("frank").post(`/api/courses/${f.courseId}/leave`), 204);
      await ok(as("instructor").delete(`/api/courses/${f.courseId}/members/${f.erin.id}`));
    });
    after(async () => {
      await QuizModel.deleteMany({ course: f.courseId, title: "gb_q" });
      await GradeModel.deleteMany({ student: f.dave.id });
      await QuizAttemptModel.deleteMany({ student: f.erin.id });
    });

    it("lists students who left or were removed with work after the enrolled ones; no work, no row", async () => {
      expect(await rows()).to.deep.equal([
        ['=HYPERLINK("http://x","gb")', false, ["missing", "missing", "graded", "open", "open"]],
        ["gb_alice", false, ["graded", "graded", "graded", "open", "open"]],
        ["gb_bob", false, ["missing", "submitted", "graded", "graded", "open"]],
        ["gb_dave", true, ["graded", "missing", "missing", "open", "open"]],
        ["gb_erin", true, ["missing", "missing", "missing", "open", "graded"]],
      ]);
      const csv = (await book("ta", 200, "?format=csv")).text.split("\r\n");
      expect(csv.slice(4, 6)).to.deep.equal([
        '"gb_dave","gb_dave@test.com","Withdrawn","7","Missing","Missing","","","70.00","28.00","70.00","28.00"',
        '"gb_erin","gb_erin@test.com","Withdrawn","Missing","Missing","Missing","","1","","0.00","","0.00"',
      ]);
    });

    it("a withdrawn student cannot read their grades; rejoining makes them a normal student", async () => {
      await mine("dave", 403);
      await ok(as("dave").post(`/api/courses/${f.courseId}/join`));
      expect((await rows()).map(([name, withdrawn]) => [name, withdrawn]).slice(-2)).to.deep.equal([["gb_dave", false], ["gb_erin", true]]);
      expect((await mine("dave")).body.items[0]).to.include({ status: "graded", mark: 7 });
    });

    it("a former student added back as a TA keeps their row, flagged withdrawn; a TA with no work has none", async () => {
      await newUser("gina");
      await ok(as("gina").post(`/api/courses/${f.courseId}/join`));
      await grade({ _id: f.items[0] }, "gina", { mark: 6, submissionComments: "mine" });
      await ok(as("instructor").delete(`/api/courses/${f.courseId}/members/${f.gina.id}`));
      await ok(as("instructor").post(`/api/courses/${f.courseId}/members`).send({ email: "gb_gina@test.com", role: "ta" }), 201);
      const all = await rows();
      expect(all.at(-1)).to.deep.equal(["gb_gina", true, ["graded", "missing", "missing", "open", "open"]]);
      expect(all.map(([name]) => name)).to.include("gb_erin").and.not.include("gb_ta");
      expect((await book("instructor", 200, "?format=csv")).text.split("\r\n")).to.include(
        '"gb_gina","gb_gina@test.com","Withdrawn","6","Missing","Missing","","","60.00","24.00","60.00","24.00"',
      );
      await book("gina", 200);
      await CourseModel.updateOne({ _id: f.courseId }, { $pull: { tas: f.gina.id } });
      await GradeModel.deleteMany({ student: f.gina.id });
    });
  });

  describe("student grades", () => {
    it("only released marks and feedback flags, totals over released marks, nobody else's data", async () => {
      const res = await mine("alice");
      expect(res.body.items.map((i) => [String(i._id), i.status, i.mark, i.late, i.feedback])).to.deep.equal([
        [f.items[0], "graded", 8, true, true], [f.items[1], "submitted", null, false, false],
        [f.items[2], "graded", 5, false, false], [f.items[3], "open", null, false, false],
      ]);
      expect(res.body.totals).to.deep.equal({ currentGrade: 80, finalSoFar: 32 });
      expect(res.text).to.not.include("gb_hidden").and.not.include(f.bob.id).and.not.include("email");
    });

    it("a student with only missing and weight-0 work has no current grade", async () => {
      const { body } = await mine("carol");
      expect(body.items.map((i) => i.status)).to.deep.equal(["missing", "missing", "graded", "open"]);
      expect(body.totals).to.deep.equal({ currentGrade: null, finalSoFar: 0 });
    });
  });
});
