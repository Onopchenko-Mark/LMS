import { z } from "zod";
import { dueDate } from "../../lib/schemas.js";

const MISSING = "Missing assignment title or total mark.";
const NEGATIVE = "Total and weight cannot be negative.";
// z.coerce: multipart sends numbers as strings.
const fields = {
  title: z.string(MISSING).trim().min(1, MISSING),
  description: z.string().trim(),
  dueDate,
  total: z.coerce.number(MISSING).positive("The total mark must be greater than 0."),
  weight: z.coerce.number("Invalid weight").min(0, NEGATIVE).max(100, "Total assignment weight cannot exceed 100."),
};

export const createBody = z.object({
  ...fields,
  description: fields.description.default(""),
  dueDate: dueDate.default(null),
  weight: fields.weight.default(0),
});
// Only the keys sent are changed; weight 0 and an empty description or due date are saved.
export const updateBody = z.object(fields).partial();

// Grade release (staff): released or not; nothing else is changed.
export const releaseBody = z.object({ released: z.boolean("Send released as true or false.") });

// Submission create and resubmit: only the comments come from the body; absent = unchanged.
export const submissionBody = z.object({ submissionComments: z.string().optional() });

// Grading: the comments sent replace the list (multipart sends one plain comment, "" clears it);
// the mark is checked against the assignment's total by the handler; absent = unchanged, and ""
// (multipart) or null (JSON) removes it: -1, ungraded, so the student can resubmit again.
// Order matters: z.coerce would turn "" and null into 0.
const UNGRADED = -1;
const mark = z.union(
  [
    z.literal("").transform(() => UNGRADED),
    z.null().transform(() => UNGRADED),
    z.coerce.number("Invalid mark").min(0, "The mark cannot be negative."),
  ],
  "Invalid mark",
);
const comment = z.object({ comment: z.string().trim().min(1, "A feedback comment cannot be empty."), date: z.coerce.date().optional() });
export const gradeBody = z.object({
  feedbackComments: z.union([z.string().trim().transform((c) => (c ? [{ comment: c }] : [])), z.array(comment)]).optional(),
  mark: mark.optional(),
});
