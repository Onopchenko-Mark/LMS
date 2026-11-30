import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { requireAuth, loadCourse, requireRole, requireStaff } from "../../middleware/auth.js";
import * as gradebook from "./gradebook.controller.js";
import { gradebookQuery } from "./gradebook.schemas.js";

// Mounted at /api/courses. Staff (instructor and TAs) read the whole gradebook; a student reads
// only their own grades.
const router = Router();
router.param("courseId", checkObjectId);

router.get("/:courseId/gradebook", requireAuth(), loadCourse(), requireStaff, validate({ query: gradebookQuery }), gradebook.gradebook);
router.get("/:courseId/grades/me", requireAuth(), loadCourse(), requireRole("student"), gradebook.mine);

export default router;
