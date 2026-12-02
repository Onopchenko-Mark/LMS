// Phase 3 step 5a (quizzes): members read, the instructor writes, staff release and list attempts,
// students start and submit once. A student sees the questions only once started and the correct
// options, score and results only once submitted and visible (released or past due). A time limit
// is enforced with a minute's grace, late work is flagged, assignment and quiz weights share one
// budget of 100, deletes cascade, and submitted attempts feed the gradebook.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import { once } from "events";
import { createServer } from "http";
import { createApp } from "../src/app.js";
import { session } from "./setup.js";
import { AssignmentModel } from "../models/courseSchemas/assignmentSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";
import { QuizAttemptModel, QuizModel } from "../models/courseSchemas/quizSchema.js";

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
const VALID = "17cb4c27783821d9764a1c2d"; // well-formed, matches no document
const DAY = 864e5;
const Q = "/api/courses/:courseId/quizzes";
const ONE = `${Q}/:quizId`;
const QUESTIONS = [
  { prompt: "qz_q1", options: ["a", "b", "c"], correct: 1, points: 2 },
  { prompt: "qz_q2", options: ["x", "y"], correct: 0, points: 3 },
];
const f = {};
const fill = (path) => path.replace(/:(\w+)/g, (_, k) => f[k]);
const call = (who, method, path) => (who === "anon" ? request.agent(server) : f[who].agent)[method.toLowerCase()](fill(path));
const ok = async (req, status = 200) => {
  const res = await req;
  expect(res.status, res.text).to.equal(status);
  return res.body;
};
const inDays = (days) => new Date(Date.now() + days * DAY).toISOString();
const createQuiz = (body, status = 201) =>
  ok(call("instructor", "POST", Q).send({ title: "qz", weight: 10, dueDate: inDays(7), questions: QUESTIONS, ...body }), status);
const at = (quizId, suffix = "") => `${Q}/${quizId}${suffix}`;
const start = (who, quizId = f.quizId, status = 201) => ok(call(who, "POST", at(quizId, "/start")), status);
const submit = (who, answers, quizId = f.quizId, status = 200) => ok(call(who, "POST", at(quizId, "/submit")).send({ answers }), status);
const release = (released, quizId = f.quizId) => ok(call("ta", "PATCH", at(quizId, "/release")).send({ released }));
const rewind = (who, quizId, ms) =>
  QuizAttemptModel.updateOne({ quiz: quizId, student: f[who].id }, { startedAt: new Date(Date.now() - ms) });

async function newUser(name) {
  const agent = request.agent(server);
  await ok(agent.post("/api/signup").send({ username: `qz_${name}`, email: `qz_${name}@test.com`, password: "pw123456" }), 201);
  return { agent, id: (await ok(agent.get("/api/session"))).user._id };
}
const newCourse = async (who, title) =>
  (await ok(call(who, "POST", "/api/courses").send({ title, visibility: "Public", status: "Published" }), 201))._id;

describe("quizzes feature", () => {
  before(async () => {
    for (const who of ["instructor", "ta", "alice", "bob", "carol", "dave", "outsider", "other"]) f[who] = await newUser(who);
    f.courseId = await newCourse("instructor", "qz_course");
    f.otherCourseId = await newCourse("other", "qz_other");
    for (const who of ["alice", "bob", "carol", "dave"]) await ok(call(who, "POST", "/api/courses/:courseId/join"));
    await CourseModel.updateOne({ _id: f.courseId }, { tas: [f.ta.id] });
    f.moduleId = (await ok(call("instructor", "POST", "/api/modules/:courseId").field("title", "qz_mod"), 201))._id;
    f.quizId = (await createQuiz({ title: "qz_1", weight: 20, timeLimit: 10, moduleId: f.moduleId }))._id;
  });
  after(() => server.close());

  describe("access", () => {
    for (const [who, method, path, status] of [
      ["anon", "GET", Q, 401], ["outsider", "GET", Q, 403], ["student", "GET", Q, 200], ["ta", "GET", Q, 200],
      ["anon", "GET", ONE, 401], ["outsider", "GET", ONE, 403], ["ta", "GET", ONE, 200],
      ["anon", "POST", Q, 401], ["outsider", "POST", Q, 403], ["student", "POST", Q, 403], ["ta", "POST", Q, 403],
      ["outsider", "PATCH", ONE, 403], ["student", "PATCH", ONE, 403], ["ta", "PATCH", ONE, 403],
      ["student", "DELETE", ONE, 403], ["ta", "DELETE", ONE, 403],
      ["anon", "PATCH", `${ONE}/release`, 401], ["student", "PATCH", `${ONE}/release`, 403],
      ["outsider", "GET", `${ONE}/attempts`, 403], ["student", "GET", `${ONE}/attempts`, 403],
      ["anon", "POST", `${ONE}/start`, 401], ["outsider", "POST", `${ONE}/start`, 403],
      ["ta", "POST", `${ONE}/start`, 403], ["instructor", "POST", `${ONE}/start`, 403],
      ["ta", "POST", `${ONE}/submit`, 403], ["instructor", "GET", `${ONE}/attempt`, 403],
      ["other", "PATCH", `/api/courses/:otherCourseId/quizzes/:quizId`, 404],
      ["other", "DELETE", `/api/courses/:otherCourseId/quizzes/:quizId`, 404],
    ])
      it(`${who} ${method} ${path} -> ${status}`, async () => {
        await ok(call(who === "student" ? "alice" : who, method, path).send({ title: "qz_tampered", released: true }), status);
        expect(await QuizModel.exists({ _id: f.quizId, title: "qz_1", released: false })).to.not.equal(null);
        expect(await QuizAttemptModel.countDocuments({ quiz: f.quizId })).to.equal(0);
      });

    it("a bad id -> 400, a missing quiz -> 404", async () => {
      await ok(call("instructor", "GET", `${Q}/abc`), 400);
      expect((await ok(call("instructor", "GET", `${Q}/${VALID}`), 404)).message).to.equal("Quiz not found");
    });
  });

  describe("create and update", () => {
    it("adds the quiz to the course and the module; total is the sum of points; the module shows no answers", async () => {
      expect(await ok(call("instructor", "GET", ONE))).to.include({ title: "qz_1", total: 5, weight: 20, timeLimit: 10, released: false });
      expect((await CourseModel.findById(f.courseId)).quizzes.map(String)).to.deep.equal([f.quizId]);
      const [module] = await ok(call("alice", "GET", "/api/modules/:courseId"));
      expect(module.activities.map((a) => [a.type, a.content.title, typeof a.content.dueDate])).to.deep.equal([["Quiz", "qz_1", "string"]]);
      expect(JSON.stringify(module)).to.not.include("qz_q1");
    });

    it("the list has no questions", async () => {
      const [item] = await ok(call("alice", "GET", Q));
      expect([item.title, item.total, "questions" in item]).to.deep.equal(["qz_1", 5, false]);
    });

    it("rejects bad input and writes nothing", async () => {
      const q = QUESTIONS[0];
      for (const [body, message] of [
        [{ title: " " }, "Missing quiz title"],
        [{ questions: [] }, "A quiz needs at least one question."],
        [{ questions: [{ ...q, options: ["a"] }] }, "A question needs 2 to 6 options."],
        [{ questions: [{ ...q, options: ["1", "2", "3", "4", "5", "6", "7"] }] }, "A question needs 2 to 6 options."],
        [{ questions: [{ ...q, correct: 3 }] }, "The correct option must be one of the options."],
        [{ questions: [{ ...q, points: 0 }] }, "Points must be greater than 0."],
        [{ dueDate: "soon" }, "Invalid due date"],
        [{ timeLimit: 0 }, "The time limit must be at least 1 minute."],
        [{ weight: 101 }, "Weight must be between 0 and 100."],
      ])
        expect((await createQuiz(body, 400)).message).to.equal(message);
      expect((await createQuiz({ moduleId: VALID }, 404)).message).to.equal("Module not found");
      expect(await QuizModel.countDocuments({ course: f.courseId })).to.equal(1);
    });

    it("questions are optional on create, but a quiz without any cannot be started", async () => {
      const empty = await createQuiz({ title: "qz_empty", weight: 0, questions: undefined });
      expect([empty.questions, empty.total]).to.deep.equal([[], 0]);
      expect((await start("alice", empty._id, 409)).message).to.equal("This quiz has no questions yet.");
      expect(await QuizAttemptModel.countDocuments({ quiz: empty._id })).to.equal(0);
      await ok(call("instructor", "DELETE", at(empty._id)));
    });

    it("assignment and quiz weights share one budget of 100", async () => {
      const assignment = (weight, status) => ok(call("instructor", "POST", "/api/assignments/:courseId").send({ title: `qz_a${weight}`, total: 10, weight }), status);
      const message = "Total weight of assignments and quizzes cannot exceed 100.";
      await assignment(60, 201); // 60 + quiz 20
      expect((await createQuiz({ weight: 21 }, 400)).message).to.equal(message);
      expect((await assignment(21, 400)).message).to.equal(message);
      expect(await ok(call("instructor", "PATCH", ONE).send({ weight: 40 }))).to.include({ weight: 40 }); // its own 20 is left out
      expect((await ok(call("instructor", "PATCH", ONE).send({ weight: 41 }), 400)).message).to.equal(message);
      await ok(call("instructor", "PATCH", ONE).send({ weight: 20 }));
    });

    it("concurrent weight writes in one course run one at a time and never pass 100", async () => {
      const message = "Total weight of assignments and quizzes cannot exceed 100.";
      const agent = f.instructor.agent;
      const course = await newCourse("instructor", "qz_race");
      const postA = (title, weight) => agent.post(`/api/assignments/${course}`).send({ title, total: 10, weight });
      const postQ = (title, weight) => agent.post(`/api/courses/${course}/quizzes`).send({ title, weight });
      const statuses = (responses) => responses.map((res) => res.status).sort();
      const total = async (course) =>
        (await Promise.all([AssignmentModel, QuizModel].map((Model) => Model.find({ course }, "weight")))).flat().reduce((sum, d) => sum + d.weight, 0);

      const created = await Promise.all([postA("qz_r1", 30), postQ("qz_r2", 30), postA("qz_r3", 30), postQ("qz_r4", 30), postA("qz_r5", 30)]);
      expect(statuses(created)).to.deep.equal([201, 201, 201, 400, 400]);
      expect(created.find((res) => res.status === 400).body.message).to.equal(message);
      expect(await total(course)).to.equal(90);

      // A rejected write in the queue does not fail the next one.
      const [tooMuch, fits] = await Promise.all([postA("qz_r6", 20), postQ("qz_r7", 10)]);
      expect([tooMuch.status, fits.status]).to.deep.equal([400, 201]);
      expect((await ok(agent.patch(`/api/courses/${course}/quizzes/${fits.body._id}`).send({ weight: 5 }))).weight).to.equal(5);

      const other = await newCourse("instructor", "qz_race2");
      const a = await ok(agent.post(`/api/assignments/${other}`).send({ title: "qz_r8", total: 10, weight: 30 }), 201);
      const q = await ok(agent.post(`/api/courses/${other}/quizzes`).send({ title: "qz_r9", weight: 30 }), 201);
      const updated = await Promise.all([
        agent.patch(`/api/assignments/${other}/${a._id}`).send({ weight: 60 }),
        agent.patch(`/api/courses/${other}/quizzes/${q._id}`).send({ weight: 60 }),
      ]);
      expect(statuses(updated)).to.deep.equal([200, 400]);
      expect(await total(other)).to.equal(90);
    });

    it("PATCH changes only the keys sent; questions may change until someone starts", async () => {
      const questions = [{ ...QUESTIONS[0], points: 4 }, QUESTIONS[1]];
      const quiz = await ok(call("instructor", "PATCH", ONE).send({ description: "d", questions, title: "qz_1" }));
      expect([quiz.total, quiz.description, quiz.weight]).to.deep.equal([7, "d", 20]);
      await ok(call("instructor", "PATCH", ONE).send({ questions: QUESTIONS, description: "" }));
    });
  });

  describe("taking a quiz", () => {
    it("before starting a student sees no questions; start returns them without the answers", async () => {
      expect("questions" in (await ok(call("alice", "GET", ONE)))).to.equal(false);
      const started = await start("alice");
      expect(started.questions.map((q) => [q.prompt, q.options, "correct" in q])).to.deep.equal([["qz_q1", ["a", "b", "c"], false], ["qz_q2", ["x", "y"], false]]);
      expect(new Date(started.startedAt).getTime()).to.be.closeTo(Date.now(), 5000);
      expect((await start("alice", f.quizId, 409)).message).to.equal("You have already started this quiz.");
      expect((await ok(call("alice", "GET", ONE))).questions.some((q) => "correct" in q)).to.equal(false);
    });

    it("once started the questions are locked; the rest stays editable", async () => {
      expect((await ok(call("instructor", "PATCH", ONE).send({ questions: QUESTIONS }), 409)).message).to.equal(
        "The questions cannot change once a student has started the quiz.");
      expect(await ok(call("instructor", "PATCH", ONE).send({ title: "qz_1b", timeLimit: 15 }))).to.include({ title: "qz_1b", timeLimit: 15 });
      await ok(call("instructor", "PATCH", ONE).send({ title: "qz_1", timeLimit: 10 }));
    });

    it("submit: started first, one answer per question, once; marked but hidden until released", async () => {
      expect((await submit("dave", [1, 0], f.quizId, 409)).message).to.equal("Start the quiz before submitting.");
      for (const answers of [[1], [1, 0, 0], [3, 0]]) await submit("alice", answers, f.quizId, 400);
      const attempt = await submit("alice", [1, null]);
      expect([attempt.answers, attempt.late, "score" in attempt, "results" in attempt]).to.deep.equal([[1, null], false, false, false]);
      expect((await submit("alice", [1, 0], f.quizId, 409)).message).to.equal("You have already submitted this quiz.");
      expect((await QuizAttemptModel.findOne({ quiz: f.quizId, student: f.alice.id })).score).to.equal(2);
      expect((await ok(call("alice", "GET", ONE))).questions.some((q) => "correct" in q)).to.equal(false);
      expect("score" in (await ok(call("alice", "GET", `${ONE}/attempt`)))).to.equal(false);
    });

    it("released: the student sees the answers, score and results; staff always see them", async () => {
      expect((await ok(call("ta", "GET", ONE))).questions.map((q) => q.correct)).to.deep.equal([1, 0]);
      await release(true);
      expect((await ok(call("alice", "GET", ONE))).questions.map((q) => q.correct)).to.deep.equal([1, 0]);
      expect(await ok(call("alice", "GET", `${ONE}/attempt`))).to.deep.include({ score: 2, results: [true, false] });
      await release(false);
      expect((await ok(call("dave", "GET", `${ONE}/attempt`), 404)).message).to.equal("You have not started this quiz.");
    });

    it("time limit: refused past the limit plus a minute's grace, accepted within it", async () => {
      await start("bob");
      await start("carol");
      await rewind("bob", f.quizId, (10 + 1) * 60e3 + 5e3);
      await rewind("carol", f.quizId, 10 * 60e3 + 30e3);
      expect((await submit("bob", [1, 0], f.quizId, 409)).message).to.equal("The time limit has passed.");
      expect((await submit("carol", [1, 0])).submittedAt).to.be.a("string");
      expect((await QuizAttemptModel.findOne({ quiz: f.quizId, student: f.carol.id })).score).to.equal(5);
    });

    it("past due: accepted and flagged late, answers visible; a due date change recomputes late", async () => {
      f.pastId = (await createQuiz({ title: "qz_past", dueDate: inDays(-1), timeLimit: null }))._id;
      await start("bob", f.pastId);
      const attempt = await submit("bob", [0, 0], f.pastId);
      expect(attempt).to.deep.include({ late: true, score: 3, results: [false, true] });
      expect((await ok(call("bob", "GET", at(f.pastId)))).questions.map((q) => q.correct)).to.deep.equal([1, 0]);
      await ok(call("instructor", "PATCH", at(f.pastId)).send({ dueDate: inDays(1) }));
      expect(await ok(call("bob", "GET", at(f.pastId, "/attempt")))).to.include({ late: false }).and.not.have.property("score");
      await ok(call("instructor", "PATCH", at(f.pastId)).send({ dueDate: inDays(-2) }));
      expect((await ok(call("bob", "GET", at(f.pastId, "/attempt")))).late).to.equal(true);
    });

    it("staff list every attempt with the student's name and email", async () => {
      const list = await ok(call("ta", "GET", `${ONE}/attempts`));
      expect(list.map((a) => [a.student.username, a.student.email, a.score]).sort()).to.deep.equal([
        ["qz_alice", "qz_alice@test.com", 2], ["qz_bob", "qz_bob@test.com", null], ["qz_carol", "qz_carol@test.com", 5],
      ]);
    });
  });

  describe("gradebook", () => {
    const quizCell = async (who) => {
      const { items, students } = await ok(call("instructor", "GET", "/api/courses/:courseId/gradebook"));
      const k = items.findIndex((i) => String(i._id) === f.quizId);
      return { item: items[k], row: students.find((s) => s.username === `qz_${who}`), k };
    };

    it("staff count every submitted attempt; the student view only visible ones", async () => {
      const { item, row, k } = await quizCell("alice");
      expect(item).to.include({ kind: "quiz", total: 5, weight: 20, released: false });
      expect(row.cells[k]).to.include({ status: "graded", mark: 2 });
      // alice: 2/5 x 20 = 8 points over weight 20; the past-due quiz is missing and counts 0.
      expect(row.totals).to.deep.equal({ currentGrade: 40, finalSoFar: 8 });
      expect(row.studentTotals).to.deep.equal({ currentGrade: null, finalSoFar: 0 });
      const mine = await ok(call("alice", "GET", "/api/courses/:courseId/grades/me"));
      expect(mine.items.find((i) => i._id === f.quizId)).to.include({ status: "submitted", mark: null });
      expect((await quizCell("bob")).row.cells[k].status).to.equal("open"); // started, never submitted
    });

    it("once released the student sees the mark and the totals count it", async () => {
      await release(true);
      const mine = await ok(call("alice", "GET", "/api/courses/:courseId/grades/me"));
      expect(mine.items.find((i) => i._id === f.quizId)).to.include({ status: "graded", mark: 2, released: true });
      expect(mine.totals).to.deep.equal({ currentGrade: 40, finalSoFar: 8 });
      const bob = await ok(call("bob", "GET", "/api/courses/:courseId/grades/me"));
      expect(bob.items.find((i) => i._id === f.pastId)).to.include({ status: "graded", mark: 3, late: true }); // past due: visible
    });
  });

  describe("delete", () => {
    it("DELETE removes the quiz, its attempts, and its course and module refs", async () => {
      await ok(call("instructor", "DELETE", ONE));
      expect(await QuizModel.exists({ _id: f.quizId })).to.equal(null);
      expect(await QuizAttemptModel.countDocuments({ quiz: f.quizId })).to.equal(0);
      expect((await CourseModel.findById(f.courseId)).quizzes.map(String)).to.deep.equal([f.pastId]);
      expect((await ModuleModel.findById(f.moduleId)).activities).to.have.length(0);
    });

    it("deleting the course removes its quizzes and attempts", async () => {
      await ok(call("instructor", "DELETE", "/api/courses/:courseId"), 204);
      expect(await QuizModel.countDocuments({ course: f.courseId })).to.equal(0);
      expect(await QuizAttemptModel.countDocuments({ course: f.courseId })).to.equal(0);
    });
  });
});
