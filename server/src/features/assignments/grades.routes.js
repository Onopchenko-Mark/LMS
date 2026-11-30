import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { requireAuth, loadCourse, requireStaff, requireInstructor } from "../../middleware/auth.js";
import { upload } from "../../middleware/upload.js";
import { loadAssignment } from "./assignments.controller.js";
import * as grades from "./grades.controller.js";
import { gradeBody } from "./assignments.schemas.js";

// Mounted at /api/assignments. Staff list submissions; only the instructor grades or deletes them
// (TAs are read-only until Phase 3). Multer runs after those checks.
const router = Router();
["courseId", "assignmentId", "submissionId", "studentId"].forEach((p) => router.param(p, checkObjectId));
const files = upload({ maxSize: 16 * 1024 * 1024 }).array("files", 5);
const instructor = [requireAuth(), loadCourse(), requireInstructor];

router.get("/grades/:courseId/:assignmentId", requireAuth(), loadCourse(), requireStaff, loadAssignment, grades.list);
router.patch("/grades/:courseId/:assignmentId/:submissionId/:studentId", instructor, loadAssignment, files, validate({ body: gradeBody }), grades.grade);
router.delete("/grades/:courseId/:assignmentId/:submissionId", instructor, loadAssignment, grades.remove);
router.delete("/grades/:courseId/:studentId", instructor, grades.removeStudent);
router.delete("/gradesAll/:courseId/:assignmentId", instructor, loadAssignment, grades.removeAll);

export default router;
