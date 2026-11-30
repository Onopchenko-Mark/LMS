import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { deadlinesQuery } from "./deadlines.schemas.js";
import { deadlines } from "./deadlines.controller.js";

// Mounted at /api/deadlines: the caller's own deadlines in the courses they take as a student.
const router = Router();
router.get("/", requireAuth(), validate({ query: deadlinesQuery }), deadlines);

export default router;
