import mongoose from "mongoose";
const { Schema } = mongoose;

// TODO: extend to include different types of questions
const quizSchema = new Schema({
  title: { type: String, required: true },
  questions: [
    {
      question: { type: String, required: true },
      options: [{ type: String, required: true }],
      correctAnswer: { type: String, required: true },
    },
  ],
});

export const QuizModel = mongoose.model("Quiz", quizSchema);
