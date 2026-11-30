import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { requireAuth, loadCourse, requireMember } from "../../middleware/auth.js";
import * as notes from "./notes.controller.js";
import { createBody, updateBody } from "./notes.schemas.js";

// Mounted at /api. Private study notes: every course member keeps their own; only the owner, while
// still a member, lists, renames or deletes them (and opens them over the document socket).
const router = Router();
["courseId", "id"].forEach((p) => router.param(p, checkObjectId));

router.get("/courses/:courseId/notes", requireAuth(), loadCourse(), requireMember, notes.list);
router.post("/courses/:courseId/notes", requireAuth(), loadCourse(), requireMember, validate({ body: createBody }), notes.create);
router.patch("/notes/:id", requireAuth(), validate({ body: updateBody }), notes.rename);
router.delete("/notes/:id", requireAuth(), notes.remove);

export default router;
