import mongoose from "mongoose";
import { HttpError } from "../lib/http-error.js";

// router.param callback: rejects malformed ObjectIds before any query runs.
export function checkObjectId(req, res, next, value) {
  if (!mongoose.isObjectIdOrHexString(value)) throw new HttpError(400, "Invalid id");
  next();
}
