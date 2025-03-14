import { BaseMaterial } from "./material.types";

export interface Quiz extends BaseMaterial {
  type: "quiz";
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
