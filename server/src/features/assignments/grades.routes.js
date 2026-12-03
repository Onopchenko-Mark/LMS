import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { requireAuth, loadCourse, requireStaff, requireInstructor } from "../../middleware/auth.js";
import { MAX_FILES, upload } from "../../middleware/upload.js";
import { uploadQuota } from "../../lib/quotas.js";
import { loadAssignment } from "./assignments.controller.js";
import * as grades from "./grades.controller.js";
import { gradeBody } from "./assignments.schemas.js";

// Mounted at /api/assignments. Staff (instructor and TAs) list and grade submissions; only the
// instructor deletes them. Multer runs after those checks.
const router = Router();
["courseId", "assignmentId", "submissionId", "studentId"].forEach((p) => router.param(p, checkObjectId));
// The grader's storage quota applies to feedback files; no rate limit, so a class can be graded.
const files = [upload().array("files", MAX_FILES), uploadQuota];
const staff = [requireAuth(), loadCourse(), requireStaff];
const instructor = [requireAuth(), loadCourse(), requireInstructor];

router.get("/grades/:courseId/:assignmentId", staff, loadAssignment, grades.list);
router.patch("/grades/:courseId/:assignmentId/:submissionId/:studentId", staff, loadAssignment, files, validate({ body: gradeBody }), grades.grade);
router.delete("/grades/:courseId/:assignmentId/:submissionId", instructor, loadAssignment, grades.remove);
router.delete("/grades/:courseId/:studentId", instructor, grades.removeStudent);
router.delete("/gradesAll/:courseId/:assignmentId", instructor, loadAssignment, grades.removeAll);

export default router;
