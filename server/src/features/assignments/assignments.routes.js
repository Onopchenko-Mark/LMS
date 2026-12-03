import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { requireAuth, loadCourse, requireMember, requireStaff, requireInstructor } from "../../middleware/auth.js";
import { MAX_FILES, upload } from "../../middleware/upload.js";
import { uploadLimit, uploadQuota } from "../../lib/quotas.js";
import * as assignments from "./assignments.controller.js";
import { createBody, releaseBody, updateBody } from "./assignments.schemas.js";

// Mounted at /api/assignments before the submit and grades routers; those paths never match these.
const router = Router();
["courseId", "assignmentId", "fileId"].forEach((p) => router.param(p, checkObjectId));
const multipart = upload();
// Upload rate limit before multer reads the body, storage quota after it parsed the files.
const files = [uploadLimit, multipart.array("files", MAX_FILES), uploadQuota];
const member = [requireAuth(), loadCourse(), requireMember];
const instructor = [requireAuth(), loadCourse(), requireInstructor];
const editOne = [instructor, assignments.loadAssignment];
const staffOne = [requireAuth(), loadCourse(), requireStaff, assignments.loadAssignment];

// Reads: course members (submission ids for staff only). Writes: the course instructor; the upload
// limits and multer run after that check.
// Grade release: staff (instructor and TAs).
router.post("/:courseId", instructor, files, validate({ body: createBody }), assignments.create);
router.get("/:courseId", member, assignments.list);
router.delete("/:courseId", instructor, assignments.removeAll);
router.patch("/editFiles/:courseId/:assignmentId", editOne, files, assignments.addFiles);
router.delete("/editFiles/:courseId/:assignmentId/:fileId", editOne, assignments.removeFile);
router.get("/:courseId/:assignmentId", member, assignments.loadAssignment, assignments.get);
router.patch("/:courseId/:assignmentId", editOne, multipart.none(), validate({ body: updateBody }), assignments.update);
router.delete("/:courseId/:assignmentId", editOne, assignments.remove);
router.patch("/:courseId/:assignmentId/release", staffOne, validate({ body: releaseBody }), assignments.release);

export default router;
