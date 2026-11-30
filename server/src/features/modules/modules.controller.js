import { HttpError } from "../../lib/http-error.js";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { FileModel } from "../../../models/courseSchemas/fileSchema.js";
import { ModuleModel } from "../../../models/courseSchemas/moduleSchema.js";
import { uploadFile, mergeFiles, removeFiles, toFileDto } from "../files/files.service.js";

const POPULATE = [{ path: "files" }, { path: "activities.content", select: "title course _id language dueDate" }];
const toModuleDto = (module) => ({ ...module.toObject(), files: module.files.map(toFileDto) });
const storeFiles = (req, module) =>
  Promise.all((req.files ?? []).map((file) => uploadFile(req.user._id, file, { type: "module", refId: module._id })));

async function assertTitleFree(course, title, exceptId) {
  if (title && (await ModuleModel.exists({ course, title, _id: { $ne: exceptId } })))
    throw new HttpError(409, `Module with title '${title}' already exists`);
}

// Deletes modules with their File records and GridFS blobs, and unlinks them from the course.
async function deleteModules(course, ids) {
  await removeFiles(await FileModel.find({ "location.type": "module", "location.refId": { $in: ids } }, "fileId"));
  await ModuleModel.deleteMany({ _id: { $in: ids } });
  await CourseModel.updateOne({ _id: course }, { $pull: { modules: { $in: ids } } });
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

export async function create(req, res) {
  const course = req.course._id;
  await assertTitleFree(course, req.body.title);
  const module = await ModuleModel.create({ ...req.body, course });
  module.files = (await storeFiles(req, module)).map((file) => file._id);
  await module.save();
  await CourseModel.updateOne({ _id: course }, { $push: { modules: module._id } });
  res.status(201).json(module);
}

export async function update(req, res) {
  await assertTitleFree(req.course._id, req.body.title, req.module._id);
  res.json(await req.module.set(req.body).save());
}

// Adds files; one with the name of an existing module file replaces it. The new files are
// stored and linked before the old ones are removed, so a failed upload keeps the old versions.
export async function addFiles(req, res) {
  if (!req.files?.length) throw new HttpError(400, "No file uploaded");
  const replaced = await mergeFiles(req.module.files, await storeFiles(req, req.module));
  await req.module.save();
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
