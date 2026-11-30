import mongoose from "mongoose";
import { z } from "zod";
import { toDueDate } from "./dueDate.js";

export const objectId = z.string().refine((v) => mongoose.isObjectIdOrHexString(v), "Invalid id");
// A string schema also rejects operator objects such as {$ne: null}. `error`: a zod message or function.
export const email = (error) => z.string({ error }).trim().toLowerCase().email({ error });
// An ISO date-time with an offset, or a date-only "YYYY-MM-DD" (see toDueDate); "" or null clears it.
export const dueDate = z
  .union([z.null(), z.literal(""), z.iso.date(), z.iso.datetime({ offset: true })], "Invalid due date")
  .transform(toDueDate);
