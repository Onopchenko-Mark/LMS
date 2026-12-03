import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { requireAuth, loadCourse, requireMember, requireInstructor } from "../../middleware/auth.js";
import { upload } from "../../middleware/upload.js";
import * as exercises from "./exercises.controller.js";
import { createBody, runBody, updateBody } from "./exercises.schemas.js";
import { rateLimit } from "../../lib/rateLimit.js";
import { storageGuard, uploadLimit } from "../../lib/quotas.js";

// Mounted at /api/courses, after the course router.
const router = Router();
["courseId", "exerciseId"].forEach((p) => router.param(p, checkObjectId));
const files = upload({ maxSize: 1024 * 1024 }).fields([{ name: "starterCode", maxCount: 1 }, { name: "testingCode", maxCount: 1 }]);
const member = [requireAuth(), loadCourse(), requireMember];
const instructor = [requireAuth(), loadCourse(), requireInstructor];
const one = "/:courseId/exercises/:exerciseId";
const runLimit = rateLimit({ limit: 10, windowMs: 60000, key: (req) => req.user._id, message: "Too many runs, try again in a minute" });
export const RUNS_PER_DAY = 200;
const runDayLimit = rateLimit({ limit: RUNS_PER_DAY, windowMs: 24 * 60 * 60000, key: (req) => req.user._id, message: `You have used your ${RUNS_PER_DAY} runs for today, try again tomorrow` });

// Reads and runs: course members (testingCode for staff only). Runs need an established account
// (requireRunAccess, checked first so a refused run uses no quota) and are limited per user.
// Writes: the course instructor; multer runs after that check. Creation shares the upload rate
// limit (code is stored inline, so the storage guard applies instead of the file quota).
router.post("/:courseId/exercises", instructor, uploadLimit, files, storageGuard, validate({ body: createBody }), exercises.create);
router.get("/:courseId/exercises", member, exercises.list);
router.get(one, member, exercises.loadExercise, exercises.get);
router.post(`${one}/run`, member, exercises.loadExercise, validate({ body: runBody }), exercises.requireRunAccess, runLimit, runDayLimit, exercises.run);
router.patch(one, instructor, exercises.loadExercise, validate({ body: updateBody }), exercises.update);
router.delete(one, instructor, exercises.loadExercise, exercises.remove);

export default router;
