import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { requireAuth, loadCourse, requireRole } from "../../middleware/auth.js";
import { upload } from "../../middleware/upload.js";
import { loadAssignment } from "./assignments.controller.js";
import * as submissions from "./submissions.controller.js";
import { submissionBody } from "./assignments.schemas.js";

// Mounted at /api/assignments. Only students enrolled in the course submit and each one
// reaches only their own submission, until it is graded; multer runs after those checks.
// Staff use grades/*.
const router = Router();
["courseId", "assignmentId", "submissionId", "fileId"].forEach((p) => router.param(p, checkObjectId));
const files = upload({ maxSize: 16 * 1024 * 1024 }).array("files", 5);
const body = validate({ body: submissionBody });
const student = [requireAuth(), loadCourse(), requireRole("student"), loadAssignment];
const own = [student, submissions.loadOwn];

router.post("/submit/:courseId/:assignmentId", student, files, body, submissions.create);
router.get("/submit/:courseId/:assignmentId", student, submissions.get);
router.patch("/submit/:courseId/:assignmentId/:submissionId", own, files, body, submissions.update);
router.delete("/submit/:courseId/:assignmentId/:submissionId/:fileId", own, submissions.removeFile);

export default router;
