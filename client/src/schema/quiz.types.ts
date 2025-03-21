import { BaseActivity } from "./activity.types";

export default interface Quiz extends BaseActivity {
  type: "Quiz";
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
