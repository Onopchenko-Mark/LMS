import { z } from "zod";

const MISSING = "Missing assignment title or total mark.";
const NEGATIVE = "Total and weight cannot be negative.";
// z.coerce: multipart sends numbers as strings.
const fields = {
  title: z.string(MISSING).trim().min(1, MISSING),
  description: z.string().trim(),
  dueDate: z.string().trim(), // "" = no due date
  total: z.coerce.number(MISSING).positive("The total mark must be greater than 0."),
  weight: z.coerce.number("Invalid weight").min(0, NEGATIVE).max(100, "Total assignment weight cannot exceed 100."),
};

export const createBody = z.object({
  ...fields,
  description: fields.description.default(""),
  dueDate: fields.dueDate.default(""),
  weight: fields.weight.default(0),
});
// Only the keys sent are changed; weight 0 and an empty description or due date are saved (RC7).
export const updateBody = z.object(fields).partial();

// Submission create and resubmit: only the comments come from the body; absent = unchanged.
export const submissionBody = z.object({ submissionComments: z.string().optional() });

// Grading: the comments sent replace the list (multipart sends one plain comment, "" clears it);
// the mark is checked against the assignment's total by the handler; absent = unchanged.
const comment = z.object({ comment: z.string().trim().min(1, "A feedback comment cannot be empty."), date: z.coerce.date().optional() });
export const gradeBody = z.object({
  feedbackComments: z.union([z.string().trim().transform((c) => (c ? [{ comment: c }] : [])), z.array(comment)]).optional(),
  mark: z.coerce.number("Invalid mark").min(0, "The mark cannot be negative.").optional(),
});
