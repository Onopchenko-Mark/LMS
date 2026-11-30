import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { requireAuth, loadCourse, requireMember, requireInstructor } from "../../middleware/auth.js";
import { upload } from "../../middleware/upload.js";
import * as assignments from "./assignments.controller.js";
import { createBody, updateBody } from "./assignments.schemas.js";

// Mounted at /api/assignments before the submit and legacy grades routers; those paths never match these.
const router = Router();
["courseId", "assignmentId", "fileId"].forEach((p) => router.param(p, checkObjectId));
const multipart = upload({ maxSize: 16 * 1024 * 1024 });
const files = multipart.array("files", 5);
const member = [requireAuth(), loadCourse(), requireMember];
const instructor = [requireAuth(), loadCourse(), requireInstructor];
const editOne = [instructor, assignments.loadAssignment];

// Reads: course members (submission ids for staff only). Writes: the course instructor; multer runs after that check.
router.post("/:courseId", instructor, files, validate({ body: createBody }), assignments.create);
router.get("/:courseId", member, assignments.list);
router.delete("/:courseId", instructor, assignments.removeAll);
router.patch("/editFiles/:courseId/:assignmentId", editOne, files, assignments.addFiles);
router.delete("/editFiles/:courseId/:assignmentId/:fileId", editOne, assignments.removeFile);
router.get("/:courseId/:assignmentId", member, assignments.loadAssignment, assignments.get);
router.patch("/:courseId/:assignmentId", editOne, multipart.none(), validate({ body: updateBody }), assignments.update);
router.delete("/:courseId/:assignmentId", editOne, assignments.remove);

export default router;
