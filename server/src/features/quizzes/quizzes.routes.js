import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { requireAuth, loadCourse, requireMember, requireRole, requireStaff, requireInstructor } from "../../middleware/auth.js";
import * as quizzes from "./quizzes.controller.js";
import { createBody, submitBody, updateBody } from "./quizzes.schemas.js";
import { releaseBody } from "../assignments/assignments.schemas.js";

// Mounted at /api/courses. Reads: members (answers per quizzes.get). Writes: the instructor.
// Release and the attempts list: staff. Start, submit and the own attempt: students.
const router = Router();
["courseId", "quizId"].forEach((p) => router.param(p, checkObjectId));
const as = (guard) => [requireAuth(), loadCourse(), guard];
const one = "/:courseId/quizzes/:quizId";
const instructorOne = [as(requireInstructor), quizzes.loadQuiz];
const studentOne = [as(requireRole("student")), quizzes.loadQuiz];
const staffOne = [as(requireStaff), quizzes.loadQuiz];

router.post("/:courseId/quizzes", as(requireInstructor), validate({ body: createBody }), quizzes.create);
router.get("/:courseId/quizzes", as(requireMember), quizzes.list);
router.get(one, as(requireMember), quizzes.loadQuiz, quizzes.get);
router.patch(one, instructorOne, validate({ body: updateBody }), quizzes.update);
router.delete(one, instructorOne, quizzes.remove);
router.patch(`${one}/release`, staffOne, validate({ body: releaseBody }), quizzes.release);
router.get(`${one}/attempts`, staffOne, quizzes.attempts);
router.post(`${one}/start`, studentOne, quizzes.start);
router.post(`${one}/submit`, studentOne, validate({ body: submitBody }), quizzes.submit);
router.get(`${one}/attempt`, studentOne, quizzes.attempt);

export default router;
