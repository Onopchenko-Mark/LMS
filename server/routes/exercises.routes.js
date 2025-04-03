import { Router } from "express";
import isAuthenticated from "../Middlewares/isAuthenticated.js";
import multer from "multer";
import isInstructor from "../middlewares/isInstructor.js";
import courseExists from "../middlewares/courseExists.js";
import {
  addExerciseToCourse,
  getAllExercises,
  getExerciseById,
  deleteExercise,
  updateExerciseCode,
} from "../controllers/exercise.controller.js";

// Router for managing exercises in a course
const router = Router({ mergeParams: true });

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
router.use(BASE_URL, isAuthenticated, courseExists, isInstructor);

router.post(BASE_URL, multerUpload, addExerciseToCourse);
router.get(BASE_URL, getAllExercises);
router.get(`${BASE_URL}/:exerciseId`, getExerciseById);
router.patch(`${BASE_URL}/:exerciseId`, updateExerciseCode);
router.delete(`${BASE_URL}/:exerciseId`, deleteExercise);

export default router;
