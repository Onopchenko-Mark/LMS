import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { requireAuth, loadCourse, requireRole } from "../../middleware/auth.js";
import { MAX_FILES, upload } from "../../middleware/upload.js";
import { rateLimit } from "../../lib/rateLimit.js";
import { uploadQuota } from "../../lib/quotas.js";
import { loadAssignment } from "./assignments.controller.js";
import * as submissions from "./submissions.controller.js";
import { submissionBody } from "./assignments.schemas.js";

// Mounted at /api/assignments. Only students enrolled in the course submit and each one
// reaches only their own submission, until it is graded; the limits and multer run after those
// checks. Submit and resubmit: 30 a user per 10 minutes (checked before multer reads the body),
// the uploader's storage quota, and per submission 10 files and 25 MB (submissions.controller).
// Staff use grades/*.
const router = Router();
["courseId", "assignmentId", "submissionId", "fileId"].forEach((p) => router.param(p, checkObjectId));
const writeLimit = rateLimit({ limit: 30, windowMs: 10 * 60000, key: (req) => req.user._id, message: "Too many submissions, try again in a few minutes" });
const files = [writeLimit, upload().array("files", MAX_FILES), uploadQuota];
const body = validate({ body: submissionBody });
const student = [requireAuth(), loadCourse(), requireRole("student"), loadAssignment];
const own = [student, submissions.loadOwn];

router.post("/submit/:courseId/:assignmentId", student, files, body, submissions.create);
router.get("/submit/:courseId/:assignmentId", student, submissions.get);
router.patch("/submit/:courseId/:assignmentId/:submissionId", own, files, body, submissions.update);
router.delete("/submit/:courseId/:assignmentId/:submissionId/:fileId", own, submissions.removeFile);

export default router;
