import isCodingFile from "../utils/isCodingFile.js";
import { ExerciseModel } from "../models/courseSchemas/exerciseSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";

// GET //

export const getExerciseById = async (req, res) => {
  const course = req.course;
  const { exerciseId } = req.params;

  if (!exerciseId)
    return res.status(400).json({ message: "Missing exercise ID" });

  try {
    let exercise = await ExerciseModel.findOne({
      _id: exerciseId,
      course: course._id,
    })
      .populate("starterCode")
      .populate("testingCode")
      .lean();

    if (!exercise.starterCode || !exercise.testingCode)
      return res.status(404).json({ message: "Code files not found" });

    return res.status(200).json(exercise);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getAllExercises = async (req, res) => {
  try {
    const course = await req.course.populate(
      "exercises",
      // Omits the starterCode and testingCode fields as well as the id of the course
      "course starterCode testingCode"
    );

    return res.status(200).json(course.exercises);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

// POST //

// Adds exercise to the course as well as a specified module (if moduleId is provided)
export const addExerciseToCourse = async (req, res) => {
  const { title, language, description, moduleId } = req.body;

  if (!title || !language)
    return res.status(400).json({ message: "Missing required fields" });

  const course = await req.course.populate("exercises");

  if (course.exercises.includes(title))
    return res
      .status(400)
      .json({ message: "Exercise with this name already exists" });

  if (!req.files.starterCode[0] || !req.files.testingCode[0])
    return res.status(400).json({ message: "Missing required files" });

  if (!isCodingFile(req.files.starterCode[0]))
    return res.status(400).json({ message: "Invalid starter code file" });

  if (!isCodingFile(req.files.testingCode[0]))
    return res.status(400).json({ message: "Invalid testing code file" });

  try {
    const newExercise = new ExerciseModel({
      title,
      description,
      course: course._id,
      language,
    });

    // Extract text content from the uploaded files
    const starterCodeText = req.files.starterCode[0].buffer.toString("utf-8");
    const testingCodeText = req.files.testingCode[0].buffer.toString("utf-8");

    // Store the extracted text in the database
    newExercise.starterCode = starterCodeText;
    newExercise.testingCode = testingCodeText;

    await newExercise.save();

    // Adds the exercise to the course
    await CourseModel.updateOne(
      { _id: course._id },
      {
        $push: { exercises: newExercise._id },
      }
    );

    // Adds the exercise to a module if moduleId is provided
    if (moduleId) {
      const module = await ModuleModel.findOne({
        _id: moduleId,
        course: course._id,
      });

      if (!module) return res.status(404).json({ message: "Module not found" });

      await ModuleModel.updateOne(
        {
          _id: moduleId,
        },
        {
          $push: { activities: { type: "Exercise", content: newExercise._id } },
        }
      );
    }

    return res.status(201).json(newExercise);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// PATCH //

// Updates the exercise code
export const updateExerciseCode = async (req, res) => {
  const { exerciseId } = req.params;
  const { starterCode, testingCode } = req.body;

  if (!exerciseId)
    return res.status(400).json({ message: "Missing exercise ID" });

  try {
    const course = await req.course.populate("exercises");

    const exercise = course.exercises.find(
      (ex) => ex._id.toString() === exerciseId
    );

    if (!exercise)
      return res.status(404).json({ message: "Exercise not found" });

    const updatedExercise = await ExerciseModel.findByIdAndUpdate(
      exerciseId,
      {
        starterCode,
        testingCode,
      },
      { new: true }
    );

    return res.status(200).json(updatedExercise);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// DELETE //
export const deleteExercise = async (req, res) => {
  const { exerciseId } = req.params;

  if (!exerciseId)
    return res.status(400).json({ message: "Missing exercise ID" });

  try {
    // Re-fetch the course with populated exercises and modules
    let course = await CourseModel.findById(req.course._id)
      .populate("exercises")
      .populate("modules");

    if (!course) return res.status(404).json({ message: "Course not found" });

    // Find the exercise in the course
    const exercise = course.exercises.find(
      (ex) => ex._id.toString() === exerciseId
    );

    if (!exercise) {
      return res
        .status(404)
        .json({ message: "Exercise not found in the course" });
    }

    // Delete exercise document
    await exercise.deleteOne();

    // Remove exercise from course
    await CourseModel.updateOne(
      { _id: course._id },
      { $pull: { exercises: exerciseId } }
    );

    // Remove exercise from all modules in one query
    await ModuleModel.updateMany(
      { _id: { $in: course.modules.map((m) => m._id) } },
      { $pull: { activities: { content: exerciseId } } }
    );

    return res.status(200).json({ message: "Exercise deleted successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
