import { Router } from "express";
import { checkObjectId } from "../../middleware/validate.js";
import { requireAuth, requireMember } from "../../middleware/auth.js";
import * as files from "./files.controller.js";

const router = Router();
router.param("fileId", checkObjectId);
router.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff"); // every response, errors included
  next();
});

// :fileId is the File document id (toFileDto's url), never the GridFS id.
router.get("/:fileId", requireAuth(), files.loadFile, requireMember, files.get);

export default router;
