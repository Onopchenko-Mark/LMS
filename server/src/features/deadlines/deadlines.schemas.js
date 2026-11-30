import { z } from "zod";
import { objectId } from "../../lib/schemas.js";

export const deadlinesQuery = z.object({
  days: z.coerce.number("Send days as a number.").int("days is a whole number.").min(1).max(60, "days is at most 60.").default(14),
  course: objectId.optional(),
});
