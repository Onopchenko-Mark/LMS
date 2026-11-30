import { HttpError } from "../../lib/http-error.js";
import { AssignmentModel } from "../../../models/courseSchemas/assignmentSchema.js";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { FileModel } from "../../../models/courseSchemas/fileSchema.js";
import { uploadFile, removeFiles, toFileDto } from "../files/files.service.js";
import { assertWeightWithinLimit, deleteAssignments } from "./assignments.service.js";

// `grades` (submission ids) is never populated and goes to staff only (C6).
function toAssignmentDto(assignment, role) {
  const { grades, ...dto } = assignment.toObject();
  return { ...dto, files: assignment.files.map(toFileDto), ...(role !== "student" && { grades }) };
}
const storeFiles = (req, assignment) =>
  Promise.all((req.files ?? []).map((file) => uploadFile(req.user._id, file, { type: "assignment", refId: assignment._id })));

async function assertTitleFree(course, title, exceptId) {
  if (title && (await AssignmentModel.exists({ course, title, _id: { $ne: exceptId } })))
    throw new HttpError(409, `Assignment with title '${title}' already exists`);
}

// Sets req.assignment; scoped by the course in the URL.
export async function loadAssignment(req, res, next) {
  req.assignment = await AssignmentModel.findOne({ _id: req.params.assignmentId, course: req.course._id });
  if (!req.assignment) throw new HttpError(404, "Assignment not found");
  next();
}

export async function list(req, res) {
  const assignments = await AssignmentModel.find({ course: req.course._id }).populate("files");
  res.json(assignments.map((a) => toAssignmentDto(a, req.courseRole)));
}

export async function get(req, res) {
  res.json(toAssignmentDto(await req.assignment.populate("files"), req.courseRole));
}

// Title and weight are checked before anything is written (one response, H8).
export async function create(req, res) {
  const course = req.course._id;
  await assertTitleFree(course, req.body.title);
  await assertWeightWithinLimit(course, req.body.weight);
  const assignment = await AssignmentModel.create({ ...req.body, course });
  assignment.files = (await storeFiles(req, assignment)).map((file) => file._id);
  await assignment.save();
  await CourseModel.updateOne({ _id: course }, { $push: { assignments: assignment._id } });
  res.status(201).json(assignment);
}

export async function update(req, res) {
  const { title, weight } = req.body;
  await assertTitleFree(req.course._id, title, req.assignment._id);
  if (weight !== undefined) await assertWeightWithinLimit(req.course._id, weight, req.assignment._id);
  res.json(await req.assignment.set(req.body).save());
}

// Adds files; one with the name of an existing assignment file replaces it. The new files are
// stored and linked before the old ones are removed, so a failed upload keeps the old versions.
export async function addFiles(req, res) {
  if (!req.files?.length) throw new HttpError(400, "No file uploaded");
  const added = await storeFiles(req, req.assignment);
  const names = added.map((file) => file.filename);
  const replaced = await FileModel.find({ _id: { $in: req.assignment.files }, filename: { $in: names } }, "fileId");
  req.assignment.files.pull(...replaced.map((file) => file._id));
  req.assignment.files.push(...added.map((file) => file._id));
  await req.assignment.save();
  await removeFiles(replaced);
  res.json(req.assignment);
}

// :fileId is the File document id (toFileDto's _id).
export async function removeFile(req, res) {
  const id = req.assignment.files.find((file) => file.equals(req.params.fileId));
  if (!id) throw new HttpError(404, "File not found in assignment");
  req.assignment.files.pull(id);
  await req.assignment.save();
  await removeFiles(await FileModel.find({ _id: id }, "fileId"));
  res.json({ message: "File deleted from assignment." });
}

export async function remove(req, res) {
  await deleteAssignments(req.course._id, [req.assignment._id]);
  res.json({ message: "Assignment deleted" });
}

export async function removeAll(req, res) {
  const ids = await AssignmentModel.find({ course: req.course._id }).distinct("_id");
  if (!ids.length) throw new HttpError(404, "No assignments found in this course");
  await deleteAssignments(req.course._id, ids);
  res.json({ message: "All assignments and files deleted" });
}
