import { HttpError } from "../../lib/http-error.js";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { ModuleModel } from "../../../models/courseSchemas/moduleSchema.js";
import { QuizAttemptModel, QuizModel, answersVisible, dueTime } from "../../../models/courseSchemas/quizSchema.js";
import { writeWithinWeightLimit } from "../assignments/assignments.service.js";
import { staffUserSelect } from "../../lib/demo.js";

const GRACE = 60 * 1000;
const isStaff = (role) => role === "instructor" || role === "ta";

// show: "none" (no questions), "questions" (without the correct options) or "answers" (whole).
function toQuizDto(quiz, show) {
  const dto = quiz.toObject();
  if (show === "answers") return dto;
  return { ...dto, questions: show === "questions" ? dto.questions.map(({ correct, ...q }) => q) : undefined };
}

// A student's own attempt: the score and which answers were right only once submitted and visible.
function toAttemptDto(attempt, quiz) {
  const { _id, startedAt, submittedAt, answers, score, late } = attempt;
  const shown = submittedAt && answersVisible(quiz);
  return { _id, quiz: quiz._id, startedAt, submittedAt, answers, late,
    ...(shown && { score, results: quiz.questions.map((q, i) => answers[i] === q.correct) }) };
}

const mine = (req) => ({ quiz: req.quiz._id, student: req.user._id });

// Sets req.quiz; scoped by the course in the URL.
export async function loadQuiz(req, res, next) {
  req.quiz = await QuizModel.findOne({ _id: req.params.quizId, course: req.course._id });
  if (!req.quiz) throw new HttpError(404, "Quiz not found");
  next();
}

export async function list(req, res) {
  res.json(await QuizModel.find({ course: req.course._id }, "-questions"));
}

// Staff see everything. A student sees the questions only once started (so a time limit holds),
// and the correct options only once submitted and visible.
export async function get(req, res) {
  if (isStaff(req.courseRole)) return res.json(req.quiz);
  const attempt = await QuizAttemptModel.findOne(mine(req), "submittedAt");
  res.json(toQuizDto(req.quiz, !attempt ? "none" : attempt.submittedAt && answersVisible(req.quiz) ? "answers" : "questions"));
}

export async function create(req, res) {
  const { moduleId, ...fields } = req.body;
  const course = req.course._id;
  if (moduleId && !(await ModuleModel.exists({ _id: moduleId, course }))) throw new HttpError(404, "Module not found");
  const quiz = await writeWithinWeightLimit(course, fields.weight, null, () => QuizModel.create({ ...fields, course }));
  await CourseModel.updateOne({ _id: course }, { $push: { quizzes: quiz._id } });
  if (moduleId) await ModuleModel.updateOne({ _id: moduleId }, { $push: { activities: { type: "Quiz", content: quiz._id } } });
  res.status(201).json(quiz);
}

// The questions are fixed once anyone has started; a due date change recomputes every late flag.
export async function update(req, res) {
  const { questions, weight } = req.body;
  if (questions && (await QuizAttemptModel.exists({ quiz: req.quiz._id })))
    throw new HttpError(409, "The questions cannot change once a student has started the quiz.");
  const moved = req.quiz.set(req.body).isModified("dueDate");
  const save = () => req.quiz.save();
  await (weight !== undefined ? writeWithinWeightLimit(req.course._id, weight, req.quiz._id, save) : save());
  const { _id, dueDate } = req.quiz;
  if (moved) await QuizAttemptModel.updateMany({ quiz: _id }, [{ $set: { late: dueDate ? { $gt: ["$submittedAt", dueDate] } : false } }]);
  res.json(req.quiz);
}

export async function release(req, res) {
  req.quiz.released = req.body.released;
  res.json(await req.quiz.save());
}

export async function remove(req, res) {
  const { _id } = req.quiz;
  await QuizAttemptModel.deleteMany({ quiz: _id });
  await req.quiz.deleteOne();
  await CourseModel.updateOne({ _id: req.course._id }, { $pull: { quizzes: _id } });
  await ModuleModel.updateMany({ course: req.course._id }, { $pull: { activities: { content: _id } } });
  res.json({ message: "Quiz deleted successfully" });
}

// One attempt per student; the unique index answers a concurrent second start with 409.
export async function start(req, res) {
  if (!req.quiz.questions.length) throw new HttpError(409, "This quiz has no questions yet.");
  if (await QuizAttemptModel.exists(mine(req))) throw new HttpError(409, "You have already started this quiz.");
  const { startedAt } = await QuizAttemptModel.create({ ...mine(req), course: req.course._id, startedAt: new Date() });
  res.status(201).json({ startedAt, questions: toQuizDto(req.quiz, "questions").questions });
}

// Marked on submit. Late work is flagged; past the time limit (plus a minute's grace) it is refused.
export async function submit(req, res) {
  const { quiz } = req;
  const { answers } = req.body;
  const attempt = await QuizAttemptModel.findOne(mine(req));
  if (!attempt) throw new HttpError(409, "Start the quiz before submitting.");
  if (attempt.submittedAt) throw new HttpError(409, "You have already submitted this quiz.");
  const now = new Date();
  if (quiz.timeLimit && now > attempt.startedAt.getTime() + quiz.timeLimit * 60 * 1000 + GRACE)
    throw new HttpError(409, "The time limit has passed.");
  if (answers.length !== quiz.questions.length || answers.some((a, i) => a >= quiz.questions[i].options.length))
    throw new HttpError(400, "Send one answer per question, each one of its options or null.");
  const score = quiz.questions.reduce((sum, q, i) => sum + (answers[i] === q.correct ? q.points : 0), 0);
  const marked = await QuizAttemptModel.findOneAndUpdate(
    { _id: attempt._id, submittedAt: null },
    { submittedAt: now, answers, score, late: now > dueTime(quiz) },
    { new: true }
  );
  if (!marked) throw new HttpError(409, "You have already submitted this quiz.");
  res.json(toAttemptDto(marked, quiz));
}

export async function attempt(req, res) {
  const found = await QuizAttemptModel.findOne(mine(req));
  if (!found) throw new HttpError(404, "You have not started this quiz.");
  res.json(toAttemptDto(found, req.quiz));
}

// Staff: every attempt with its student's name and email (demo accounts get no emails).
export async function attempts(req, res) {
  res.json(await QuizAttemptModel.find({ quiz: req.quiz._id }).populate("student", await staffUserSelect(req.user._id)));
}
