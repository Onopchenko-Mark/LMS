import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { deadlinesQuery } from "./deadlines.schemas.js";
import { deadlines, toGrade } from "./deadlines.controller.js";

// Mounted at /api/deadlines: the caller's own deadlines in their courses, and as course staff the
// submissions waiting for a mark. Both are scoped to the caller's memberships, so no course guard.
const router = Router();
router.get("/", requireAuth(), validate({ query: deadlinesQuery }), deadlines);
router.get("/to-grade", requireAuth(), toGrade);

export default router;
