import mongoose from "mongoose";
import { z } from "zod";

export const objectId = z.string().refine((v) => mongoose.isObjectIdOrHexString(v), "Invalid id");
// A string schema also rejects operator objects such as {$ne: null}. `error`: a zod message or function.
export const email = (error) => z.string({ error }).trim().toLowerCase().email({ error });
