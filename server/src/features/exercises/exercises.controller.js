import { HttpError, duplicateTitleAs } from "../../lib/http-error.js";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { ExerciseModel } from "../../../models/courseSchemas/exerciseSchema.js";
import { ModuleModel } from "../../../models/courseSchemas/moduleSchema.js";
import { buildProgram, runProgram } from "./runner.service.js";

const EXTENSIONS = { python: ["py"], javascript: ["js", "mjs"], java: ["java"] };
const utf8 = new TextDecoder("utf-8", { fatal: true });

// The file's text. Checked by extension and content: browsers send several MIME types per
// language (text/x-python, text/javascript, "" ...) and the type is never served back.
function readCode(file, language, label) {
  try {
    if (!EXTENSIONS[language].includes(file.originalname.split(".").pop().toLowerCase())) throw new Error();
    return utf8.decode(file.buffer);
  } catch {
    throw new HttpError(400, `Invalid ${label} file`);
  }
}

// Sets req.exercise; scoped by the course in the URL.
export async function loadExercise(req, res, next) {
  req.exercise = await ExerciseModel.findOne({ _id: req.params.exerciseId, course: req.course._id });
  if (!req.exercise) throw new HttpError(404, "Exercise not found");
  next();
}

export async function list(req, res) {
  res.json(await ExerciseModel.find({ course: req.course._id }, "title description language"));
}

const isStaff = (req) => req.courseRole === "instructor" || req.courseRole === "ta";

// The hidden tests are for staff only.
export function get(req, res) {
  res.json({ ...req.exercise.toObject(), testingCode: isStaff(req) ? req.exercise.testingCode : undefined });
}

// Runs the edited file with the stored other one: students their code against the hidden
// tests, staff also edited tests against the stored starter code.
export async function run(req, res) {
  const { code, file } = req.valid.body;
  if (file === "testingCode" && !isStaff(req)) throw new HttpError(403, "Only staff can run the testing code");
  res.json(await runProgram(req.exercise.language, buildProgram(req.exercise, file, code)));
}

// Everything is checked before anything is written, so a failed request creates nothing.
export async function create(req, res) {
  const { moduleId, ...fields } = req.body;
  const [starter, testing] = [req.files?.starterCode?.[0], req.files?.testingCode?.[0]];
  if (!starter || !testing) throw new HttpError(400, "Missing required files");
  const starterCode = readCode(starter, fields.language, "starter code");
  const testingCode = readCode(testing, fields.language, "testing code");
  const course = req.course._id;
  // The unique {course, title} index answers a request that passed this check concurrently.
  const taken = () => new HttpError(409, "Exercise with this name already exists");
  if (await ExerciseModel.exists({ course, title: fields.title })) throw taken();
  if (moduleId && !(await ModuleModel.exists({ _id: moduleId, course }))) throw new HttpError(404, "Module not found");

  const exercise = await ExerciseModel.create({ ...fields, course, starterCode, testingCode }).catch(duplicateTitleAs(taken()));
  await CourseModel.updateOne({ _id: course }, { $push: { exercises: exercise._id } });
  if (moduleId) await ModuleModel.updateOne({ _id: moduleId }, { $push: { activities: { type: "Exercise", content: exercise._id } } });
  res.status(201).json(exercise);
}

export async function update(req, res) {
  res.json(await req.exercise.set(req.body).save());
}

export async function remove(req, res) {
  const { _id } = req.exercise;
  await req.exercise.deleteOne();
  await CourseModel.updateOne({ _id: req.course._id }, { $pull: { exercises: _id } });
  await ModuleModel.updateMany({ course: req.course._id }, { $pull: { activities: { content: _id } } });
  res.json({ message: "Exercise deleted successfully" });
}
