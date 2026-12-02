import { HttpError, duplicateTitleAs } from "../../lib/http-error.js";
import { AssignmentModel } from "../../../models/courseSchemas/assignmentSchema.js";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { FileModel } from "../../../models/courseSchemas/fileSchema.js";
import { GradeModel } from "../../../models/courseSchemas/gradeSchema.js";
import { storeUploads, linkOrDiscard, mergeFiles, removeFiles, toFileDto } from "../files/files.service.js";
import { deleteAssignments, markLate, writeWithinWeightLimit } from "./assignments.service.js";

// `grades` (submission ids) is never populated and goes to staff only.
function toAssignmentDto(assignment, role) {
  const { grades, ...dto } = assignment.toObject();
  return { ...dto, files: assignment.files.map(toFileDto), ...(role !== "student" && { grades }) };
}
const storeFiles = (req, assignment) => storeUploads(req.user._id, req.files, { type: "assignment", refId: assignment._id });

// The unique {course, title} index answers a request that passed this check concurrently.
const titleTaken = (title) => new HttpError(409, `Assignment with title '${title}' already exists`);
async function assertTitleFree(course, title, exceptId) {
  if (title && (await AssignmentModel.exists({ course, title, _id: { $ne: exceptId } }))) throw titleTaken(title);
}

// Grading caps a mark at the total, so the total cannot drop below a mark already given.
async function assertTotalCoversMarks(assignment, total) {
  if (total === undefined || total >= assignment.total) return;
  const top = await GradeModel.findOne({ course: assignment.course, assignment: assignment._id, mark: { $gt: total } }, "mark")
    .sort({ mark: -1 })
    .lean();
  if (top) throw new HttpError(400, `The total cannot be lower than a mark already given (${top.mark}).`);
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

// Title and weight are checked before anything is written (one response). All or nothing: if a
// later step fails, the assignment and its files are removed again.
export async function create(req, res) {
  const course = req.course._id;
  await assertTitleFree(course, req.body.title);
  const assignment = new AssignmentModel({ ...req.body, course });
  await assignment.validate();
  const stored = await storeFiles(req, assignment);
  assignment.files = stored.map((file) => file._id);
  await linkOrDiscard(stored, async () => {
    try {
      await writeWithinWeightLimit(course, req.body.weight, null, () =>
        assignment.save().catch(duplicateTitleAs(titleTaken(req.body.title))),
      );
      await CourseModel.updateOne({ _id: course }, { $push: { assignments: assignment._id } });
    } catch (err) {
      await AssignmentModel.deleteOne({ _id: assignment._id }).catch(() => {});
      throw err;
    }
  });
  res.status(201).json(assignment);
}

export async function update(req, res) {
  const { title, weight, total } = req.body;
  await assertTitleFree(req.course._id, title, req.assignment._id);
  await assertTotalCoversMarks(req.assignment, total);
  const moved = req.assignment.set(req.body).isModified("dueDate");
  const save = () => req.assignment.save().catch(duplicateTitleAs(titleTaken(title)));
  await (weight !== undefined ? writeWithinWeightLimit(req.course._id, weight, req.assignment._id, save) : save());
  if (moved) await markLate(req.assignment);
  res.json(req.assignment);
}

// Releases (or withdraws) the assignment's marks and feedback to its students.
export async function release(req, res) {
  req.assignment.released = req.body.released;
  await req.assignment.save();
  res.json(toAssignmentDto(await req.assignment.populate("files"), req.courseRole));
}

// Adds files; one with the name of an existing assignment file replaces it. The new files are
// stored and linked before the old ones are removed, so a failed upload keeps the old versions
// and a failed save removes the new ones.
export async function addFiles(req, res) {
  if (!req.files?.length) throw new HttpError(400, "No file uploaded");
  const stored = await storeFiles(req, req.assignment);
  const replaced = await linkOrDiscard(stored, async () => {
    const replaced = await mergeFiles(req.assignment.files, stored);
    await req.assignment.save();
    return replaced;
  });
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
