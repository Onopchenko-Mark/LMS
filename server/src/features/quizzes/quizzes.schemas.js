import { z } from "zod";
import { dueDate, objectId } from "../../lib/schemas.js";

const MISSING = "Missing quiz title";
const question = z
  .object({
    prompt: z.string("Every question needs a prompt.").trim().min(1, "Every question needs a prompt."),
    options: z.array(z.string().trim().min(1, "Options cannot be empty."), "Send the options as a list.")
      .min(2, "A question needs 2 to 6 options.").max(6, "A question needs 2 to 6 options."),
    correct: z.number("Mark the correct option.").int().min(0, "Mark the correct option."),
    points: z.number("Invalid points").positive("Points must be greater than 0.")
      .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, "Points can have at most 2 decimal places."),
  })
  .refine((q) => q.correct < q.options.length, "The correct option must be one of the options.");
const fields = {
  title: z.string(MISSING).trim().min(1, MISSING),
  description: z.string().trim(),
  dueDate,
  weight: z.number("Invalid weight").min(0, "Weight must be between 0 and 100.").max(100, "Weight must be between 0 and 100."),
  timeLimit: z.number("Invalid time limit").int().positive("The time limit must be at least 1 minute.").nullable(),
  questions: z.array(question, "Send the questions as a list.").min(1, "A quiz needs at least one question."),
};

// The questions may come later, from the quiz editor; a student cannot start a quiz without any.
export const createBody = z.object({
  ...fields,
  questions: fields.questions.default([]),
  description: fields.description.default(""),
  dueDate: dueDate.default(null),
  weight: fields.weight.default(0),
  timeLimit: fields.timeLimit.default(null),
  moduleId: objectId.optional(),
});
// Only the keys sent are changed; released has its own route.
export const updateBody = z.object(fields).partial();

// An option index per question, or null for none; checked against the quiz by the handler.
export const submitBody = z.object({
  answers: z.array(z.number().int().min(0).nullable(), "Send one answer per question."),
});
