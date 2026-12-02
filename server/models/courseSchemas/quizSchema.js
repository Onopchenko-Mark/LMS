import mongoose from "mongoose";
const { Schema } = mongoose;

// Points to 2 decimals, float noise removed: 0.1 + 0.2 -> 0.3.
export const roundPoints = (n) => Math.round(n * 100) / 100;

// Multiple choice, one correct option per question.
const questionSchema = new Schema({
  prompt: { type: String, required: true },
  options: { type: [String], validate: (v) => v.length >= 2 && v.length <= 6 },
  correct: { type: Number, required: true, min: 0 }, // index into options
  points: { type: Number, required: true, min: 0 },
});

const quizSchema = new Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: "" },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    dueDate: { type: Date, default: null },
    weight: { type: Number, min: 0, max: 100, default: 0 },
    timeLimit: { type: Number, min: 1, default: null }, // minutes; null: untimed
    released: { type: Boolean, default: false }, // students see answers and scores once released or past due
    questions: [questionSchema],
    total: { type: Number }, // sum of the questions' points, kept by the hook below
    locked: { type: Boolean, default: false }, // set by the first start; the questions are fixed once true
  },
  { timestamps: true }
);

quizSchema.pre("validate", function (next) {
  this.total = roundPoints(this.questions.reduce((sum, q) => sum + q.points, 0));
  next();
});

// One per student and quiz: created on start, marked on submit.
const quizAttemptSchema = new Schema({
  quiz: { type: Schema.Types.ObjectId, ref: "Quiz", required: true },
  course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
  student: { type: Schema.Types.ObjectId, ref: "User", required: true },
  startedAt: { type: Date, required: true },
  submittedAt: { type: Date, default: null },
  answers: [{ type: Number, default: null }], // option index per question; null: unanswered
  score: { type: Number, default: null },
  late: { type: Boolean, default: false }, // submittedAt > the quiz's dueDate; recomputed when it changes
});

quizAttemptSchema.index({ quiz: 1, student: 1 }, { unique: true });

// Students see answers and scores once the quiz is released or its due date has passed.
export const dueTime = (quiz) => quiz.dueDate?.getTime() ?? Infinity;
export const answersVisible = (quiz, now = Date.now()) => quiz.released || dueTime(quiz) < now;

export const QuizModel = mongoose.model("Quiz", quizSchema);
export const QuizAttemptModel = mongoose.model("QuizAttempt", quizAttemptSchema);
