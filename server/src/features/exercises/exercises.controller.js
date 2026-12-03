import { HttpError, duplicateTitleAs } from "../../lib/http-error.js";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { ExerciseModel } from "../../../models/courseSchemas/exerciseSchema.js";
import { ModuleModel } from "../../../models/courseSchemas/moduleSchema.js";
import { UserModel } from "../../../models/userSchema.js";
import { googleEnabled } from "../auth/google.service.js";
import { buildProgram, runProgram, withRunSlot } from "./runner.service.js";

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

// Runs execute untrusted code on Piston, so throwaway sign-ups wait: only demo accounts,
// accounts signed in with Google (a verified email) and accounts this old may run code.
export const RUN_MIN_ACCOUNT_AGE_MS = 24 * 60 * 60000;
export async function requireRunAccess(req, res, next) {
  const user = await UserModel.findById(req.user._id, "demo googleId register_date").lean();
  const wait = user ? user.register_date.getTime() + RUN_MIN_ACCOUNT_AGE_MS - Date.now() : RUN_MIN_ACCOUNT_AGE_MS;
  if (user?.demo || user?.googleId || wait <= 0) return next();
  const hours = Math.ceil(wait / 3600000);
  const google = googleEnabled() ? " Continue with Google to run code now." : "";
  throw new HttpError(403, `New accounts can run code ${RUN_MIN_ACCOUNT_AGE_MS / 3600000} hours after sign-up: try again in about ${hours} hour${hours === 1 ? "" : "s"}.${google}`);
}

// Students see only the verdict: their code shares the process (and file) with the hidden
// tests, so anything the run prints could be the tests' source. Exit code and signal are
// dropped too, so they cannot carry it out a byte at a time.
const VERDICTS = {
  pass: "All tests passed.",
  compile: "Your code did not compile.",
  stopped: "Your code was stopped: it ran too long or used too much memory.",
  fail: "Your code did not pass the tests.",
};
const verdict = ({ stage, ok, signal }) => ({
  stage,
  ok,
  output: VERDICTS[ok ? "pass" : stage === "compile" ? "compile" : signal ? "stopped" : "fail"],
  exitCode: null,
  signal: null,
});

// Runs the edited file with the stored other one: students their code against the hidden
// tests (and get only the verdict), staff also edited tests against the stored starter code.
export async function run(req, res) {
  const { code, file } = req.valid.body;
  if (file === "testingCode" && !isStaff(req)) throw new HttpError(403, "Only staff can run the testing code");
  const source = buildProgram(req.exercise, file, code);
  const result = await withRunSlot(String(req.user._id), req.ip, () => runProgram(req.exercise.language, source));
  res.json(isStaff(req) ? result : verdict(result));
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
