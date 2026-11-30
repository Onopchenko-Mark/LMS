import mongoose from "mongoose";
import { z } from "zod";

export const objectId = z.string().refine((v) => mongoose.isObjectIdOrHexString(v), "Invalid id");
// A string schema also rejects operator objects such as {$ne: null}.
export const email = z.string().trim().toLowerCase().email();
