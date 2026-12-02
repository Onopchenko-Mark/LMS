import { BaseActivity } from "./activity.types";

// Multiple choice, one correct option. Students get `correct` only once the answers are visible.
export type QuizQuestion = { _id?: string; prompt: string; options: string[]; correct?: number; points: number };

// What GET /courses/:id/quizzes/:quizId sends. A student gets the questions only once started.
export default interface Quiz extends BaseActivity {
  weight: number;
  timeLimit: number | null; // minutes; null: untimed
  released: boolean;
  total: number; // the sum of the questions' points
  questions?: QuizQuestion[];
}

// answers: an option index per question, null for none. A student gets score and results
// (right or wrong per question) only once submitted and visible.
export type QuizAttempt = {
  _id: string;
  startedAt: string;
  submittedAt: string | null;
  answers: (number | null)[];
  late: boolean;
  score?: number;
  results?: boolean[];
  serverNow?: string; // GET .../attempt only: the server's clock when it answered
};

// GET .../attempts (staff): every attempt with its student.
export type StaffAttempt = Omit<QuizAttempt, "score" | "results"> & {
  student: { _id: string; username: string; email?: string }; // no email for demo viewers
  score: number | null;
};
