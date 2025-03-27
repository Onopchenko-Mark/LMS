import { Router } from "express";
import isCodingFile from "../utils/isCodingFile.js";
import isAuthenticated from "../Middlewares/isAuthenticated.js";
import multer from "multer";
import uploadFile from "../utils/uploadFile.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";
import { ExerciseModel } from "../models/courseSchemas/exerciseSchema.js";

// Router for managing exercises in a course module
const router = Router();

const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
}).fields([
  { name: "starterCode", maxCount: 1 },
  { name: "testingCode", maxCount: 1 },
]);

// Create a new exercise in the specified module
router.post("/", isAuthenticated, multerUpload, async (req, res) => {
  const { courseId, moduleId, title, language, description } = req.body;

  if (!title || !courseId || !moduleId) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  const course = await CourseModel.findById(courseId);
  if (!course) {
    return res.status(404).json({ message: "Course not found" });
  }

  const isInstructor = course.instructor.equals(req.session.user._id);
  if (!isInstructor) {
    return res.status(403).json({ message: "Not authorized" });
  }

  const module = await ModuleModel.findById(moduleId);
  if (!module) {
    return res.status(404).json({ message: "Module not found" });
  }

  const existingExercise = await ExerciseModel.findOne({
    title,
    course: courseId,
  });

  if (existingExercise) {
    return res
      .status(400)
      .json({ message: "Exercise with this title already exists" });
  }

  if (!req.files.starterCode[0] || !req.files.testingCode[0]) {
    return res.status(400).json({ message: "Missing required files" });
  }

  if (!isCodingFile(req.files.starterCode[0])) {
    return res.status(400).json({ message: "Invalid starter code file" });
  }

  if (!isCodingFile(req.files.testingCode[0])) {
    return res.status(400).json({ message: "Invalid testing code file" });
  }

  try {
    const newExercise = new ExerciseModel({
      title,
      description,
      course: courseId,
      language,
    });

    // Upload the files to the exercise
    const starterCodeFile = req.files.starterCode[0];
    const testingCodeFile = req.files.testingCode[0];

    const starterCodeId = await uploadFile(
      req.session.user._id,
      starterCodeFile,
      {
        type: "exercise",
        refId: newExercise._id,
      }
    );

    const testingCodeId = await uploadFile(
      req.session.user._id,
      testingCodeFile,
      {
        type: "exercise",
        refId: newExercise._id,
      }
    );

    newExercise.starterCode = starterCodeId;
    newExercise.testingCode = testingCodeId;

    console.log(newExercise);

    await newExercise.save();

    module.activities.push({
      type: "Exercise",
      content: newExercise._id,
    });

    await module.save();

    return res.status(201).json(newExercise);
  } catch (error) {
    return res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
