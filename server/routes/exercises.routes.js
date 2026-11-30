import { Router } from "express";
import { checkObjectId } from "../src/middleware/validate.js";
import isAuthenticated from "../Middlewares/isAuthenticated.js";
import multer from "multer";
import isInstructor from "../Middlewares/isInstructor.js";
import courseExists from "../Middlewares/courseExists.js";
import {
  addExerciseToCourse,
  getAllExercises,
  getExerciseById,
  deleteExercise,
  updateExercise,
} from "../controllers/exercise.controller.js";

// Router for managing exercises in a course
const router = Router({ mergeParams: true });
["courseId", "exerciseId"].forEach((p) => router.param(p, checkObjectId));

const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
}).fields([
  { name: "starterCode", maxCount: 1 },
  { name: "testingCode", maxCount: 1 },
]);

const BASE_URL = "/api/courses/:courseId/exercises";

// Middlewares that run for all routes
// Check if the user  is authenticated, the course exists, and the user is an instructor for that course
router.use(BASE_URL, isAuthenticated, courseExists);

router.post(BASE_URL, multerUpload, isInstructor, addExerciseToCourse);
router.get(BASE_URL, getAllExercises);
router.get(`${BASE_URL}/:exerciseId`, getExerciseById);
router.patch(`${BASE_URL}/:exerciseId`, isInstructor, updateExercise);
router.delete(`${BASE_URL}/:exerciseId`, isInstructor, deleteExercise);

export default router;
