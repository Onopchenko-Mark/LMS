import { HttpError, duplicateTitleAs } from "../../lib/http-error.js";
import { limits } from "../../lib/quotas.js";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { ExerciseModel } from "../../../models/courseSchemas/exerciseSchema.js";
import { FileModel } from "../../../models/courseSchemas/fileSchema.js";
import { ModuleModel } from "../../../models/courseSchemas/moduleSchema.js";
import { QuizAttemptModel, QuizModel } from "../../../models/courseSchemas/quizSchema.js";
import { storeUploads, linkOrDiscard, mergeFiles, removeFiles, toFileDto } from "../files/files.service.js";

const POPULATE = [{ path: "files" }, { path: "activities.content", select: "title course _id language dueDate" }];
const toModuleDto = (module) => ({ ...module.toObject(), files: module.files.map(toFileDto) });
const storeFiles = (req, module) => storeUploads(req.user._id, req.files, { type: "module", refId: module._id });

// The unique {course, title} index answers a request that passed this check concurrently.
const titleTaken = (title) => new HttpError(409, `Module with title '${title}' already exists`);
async function assertTitleFree(course, title, exceptId) {
  if (title && (await ModuleModel.exists({ course, title, _id: { $ne: exceptId } }))) throw titleTaken(title);
}

// Deletes modules with their quizzes (and attempts), exercises, File records and GridFS blobs,
// and unlinks all of them from the course. Assignments are only unlinked: they live on the
// Assignments tab. The modules go last, so a failed run can be retried.
async function deleteModules(course, ids) {
  const modules = await ModuleModel.find({ _id: { $in: ids } }, "activities").lean();
  const owned = (type) => modules.flatMap((m) => m.activities.filter((a) => a.type === type).map((a) => a.content));
  const [quizzes, exercises] = [owned("Quiz"), owned("Exercise")];
  await QuizAttemptModel.deleteMany({ course, quiz: { $in: quizzes } });
  await Promise.all([
    QuizModel.deleteMany({ course, _id: { $in: quizzes } }),
    ExerciseModel.deleteMany({ course, _id: { $in: exercises } }),
    removeFiles(await FileModel.find({ "location.type": "module", "location.refId": { $in: ids } }, "fileId")),
  ]);
  await ModuleModel.deleteMany({ _id: { $in: ids } });
  await CourseModel.updateOne(
    { _id: course },
    { $pull: { modules: { $in: ids }, quizzes: { $in: quizzes }, exercises: { $in: exercises } } }
  );
}

// Sets req.module; scoped by the course in the URL.
export async function loadModule(req, res, next) {
  req.module = await ModuleModel.findOne({ _id: req.params.moduleId, course: req.course._id });
  if (!req.module) throw new HttpError(404, "Module not found");
  next();
}

// In the course's `modules` order (GET /api/courses/:id uses the same list).
export async function list(req, res) {
  const { modules } = await CourseModel.findById(req.course._id, "modules").populate({ path: "modules", populate: POPULATE });
  res.json(modules.map(toModuleDto));
}

// Saves the course's module order. The update only matches the list that was checked, so a module
// added or deleted meanwhile is never lost (409 instead).
export async function reorder(req, res) {
  const { modules } = await CourseModel.findById(req.course._id, "modules").lean();
  const sorted = (ids) => ids.map(String).sort().join();
  if (sorted(req.body.moduleIds) !== sorted(modules))
    throw new HttpError(400, "Send every module of this course exactly once.");
  const { matchedCount } = await CourseModel.updateOne({ _id: req.course._id, modules }, { modules: req.body.moduleIds });
  if (!matchedCount) throw new HttpError(409, "The modules changed meanwhile; reload and try again.");
  await list(req, res);
}

export async function get(req, res) {
  res.json(toModuleDto(await req.module.populate(POPULATE)));
}

// All or nothing: checks run before any write, and if a later step fails the module and its
// files are removed again.
export async function create(req, res) {
  const course = req.course._id;
  if ((await ModuleModel.countDocuments({ course })) >= limits.maxModulesPerCourse)
    throw new HttpError(403, `A course can have at most ${limits.maxModulesPerCourse} modules.`);
  await assertTitleFree(course, req.body.title);
  const module = new ModuleModel({ ...req.body, course });
  await module.validate();
  const stored = await storeFiles(req, module);
  module.files = stored.map((file) => file._id);
  await linkOrDiscard(stored, async () => {
    try {
      await module.save().catch(duplicateTitleAs(titleTaken(req.body.title)));
      await CourseModel.updateOne({ _id: course }, { $push: { modules: module._id } });
    } catch (err) {
      await ModuleModel.deleteOne({ _id: module._id }).catch(() => {});
      throw err;
    }
  });
  res.status(201).json(module);
}

export async function update(req, res) {
  await assertTitleFree(req.course._id, req.body.title, req.module._id);
  res.json(await req.module.set(req.body).save().catch(duplicateTitleAs(titleTaken(req.body.title))));
}

// Adds files; one with the name of an existing module file replaces it. The new files are
// stored and linked before the old ones are removed, so a failed upload keeps the old versions
// and a failed save removes the new ones.
export async function addFiles(req, res) {
  if (!req.files?.length) throw new HttpError(400, "No file uploaded");
  const stored = await storeFiles(req, req.module);
  const replaced = await linkOrDiscard(stored, async () => {
    const replaced = await mergeFiles(req.module.files, stored);
    await req.module.save();
    return replaced;
  });
  await removeFiles(replaced);
  res.json(req.module);
}

// :fileId is the File document id (toFileDto's _id).
export async function removeFile(req, res) {
  const id = req.module.files.find((file) => file.equals(req.params.fileId));
  if (!id) throw new HttpError(404, "File not found in module");
  req.module.files.pull(id);
  await req.module.save();
  await removeFiles(await FileModel.find({ _id: id }, "fileId"));
  res.json({ message: "File deleted from module." });
}

export async function remove(req, res) {
  await deleteModules(req.course._id, [req.module._id]);
  res.json({ message: "Module deleted" });
}

export async function removeAll(req, res) {
  const ids = await ModuleModel.find({ course: req.course._id }).distinct("_id");
  if (!ids.length) throw new HttpError(404, "No modules found in this course");
  await deleteModules(req.course._id, ids);
  res.json({ message: "All modules and files deleted" });
}
