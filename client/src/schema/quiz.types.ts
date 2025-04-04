import Activity, { BaseActivity } from "./activity.types";

export default interface Quiz extends BaseActivity {
  questions: QuizQuestion[];
}

export type QuizQuestionType = "mcq" | "answer";

interface QuizQuestion {
  question: string;
  type: QuizQuestionType;
}

export interface MCQuestion extends QuizQuestion {
  type: "mcq";
  options: string[];
  correctAnswer: MCQuestion["options"][number];
}

export interface AnswerQuestion extends QuizQuestion {
  type: "answer";
  correctAnswer: string;
}

// Type guards
export const isQuiz = (activity: Activity["content"]): activity is Quiz =>
  (activity as Quiz).questions !== undefined;
export const isMCQuestion = (question: QuizQuestion): question is MCQuestion =>
  question.type === "mcq";
export const isAnswerQuestion = (
  question: QuizQuestion
): question is AnswerQuestion => question.type === "answer";
