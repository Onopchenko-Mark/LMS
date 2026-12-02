import { z } from "zod";
import { email } from "../../lib/schemas.js";

// Form inputs send "" for an empty date or difficulty: a date is cleared (null), a difficulty unset.
const blankTo = (value, schema) => z.preprocess((v) => (v === "" ? value : v), schema);
const date = blankTo(null, z.coerce.date().nullable());
const status = z.enum(["Published", "Draft", "Archived"]);
const prerequisite = z.string().trim()
  .min(1, "A prerequisite cannot be empty.")
  .max(30, "A prerequisite is at most 30 characters.");

// The editable fields. Never instructor, students, tas or content arrays.
const fields = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().nullish().transform((v) => v ?? ""),
  visibility: z.enum(["Public", "Private"]),
  price: z.coerce.number().min(0),
  difficulty: blankTo(undefined, z.enum(["Beginner", "Intermediate", "Advanced"]).optional()),
  prerequisites: z.array(prerequisite).max(10, "A course has at most 10 prerequisites."),
  startDate: date,
  endDate: date,
});

export const updateCourseBody = fields.partial();
// Create may still set status (the tests create Published courses); the UI leaves the Draft default.
export const createCourseBody = updateCourseBody.required({ title: true, visibility: true }).extend({ status: status.optional() });
export const statusBody = z.object({ status });
export const memberBody = z.object({ email: email("A valid email is required"), role: z.enum(["student", "ta"]) });
