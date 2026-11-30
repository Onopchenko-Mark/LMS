import { HttpError } from "../../lib/http-error.js";
import { AssignmentModel } from "../../../models/courseSchemas/assignmentSchema.js";
import { FileModel } from "../../../models/courseSchemas/fileSchema.js";
import { GradeModel } from "../../../models/courseSchemas/gradeSchema.js";
import { uploadFile, removeFiles, toFileDto } from "../files/files.service.js";

// A submission is a Grade doc. A date-only due date (the UI's <input type="date">) ends at the
// end of that day anywhere on earth (UTC-12), so nobody is flagged before their local midnight.
// No or unparsable due date: never late. Late work is accepted and flagged, never rejected.
function stamp(grade, { dueDate }) {
  grade.submissionDate = new Date();
  grade.late = grade.submissionDate > Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? `${dueDate}T23:59:59.999-12:00` : dueDate);
}
const storeFiles = (req, grade) =>
  Promise.all((req.files ?? []).map((file) => uploadFile(req.user._id, file, { type: "grade", refId: grade._id })));

async function toSubmissionDto(grade) {
  await grade.populate("submissionFiles feedbackFiles");
  return { ...grade.toObject(), submissionFiles: grade.submissionFiles.map(toFileDto), feedbackFiles: grade.feedbackFiles.map(toFileDto) };
}

// Sets req.submission to the caller's own submission to req.assignment; anyone else's is a 404 (C6).
export async function loadOwn(req, res, next) {
  req.submission = await GradeModel.findOne({ _id: req.params.submissionId, assignment: req.assignment._id, student: req.user._id });
  if (!req.submission) throw new HttpError(404, "Submission not found");
  next();
}

export async function get(req, res) {
  const grade = await GradeModel.findOne({ assignment: req.assignment._id, student: req.user._id });
  if (!grade) throw new HttpError(404, "No submission for this assignment");
  res.json(await toSubmissionDto(grade));
}

// One submission per student and assignment; later changes go through PATCH.
export async function create(req, res) {
  const { assignment, user } = req;
  if (await GradeModel.exists({ assignment: assignment._id, student: user._id }))
    throw new HttpError(409, "You have already submitted this assignment");
  // feedbackDate is required by the schema; grading sets it again.
  const grade = new GradeModel({ ...req.body, assignment: assignment._id, course: req.course._id, student: user._id, feedbackDate: new Date() });
  stamp(grade, assignment);
  grade.submissionFiles = (await storeFiles(req, grade)).map((file) => file._id);
  await grade.save();
  await AssignmentModel.updateOne({ _id: assignment._id }, { $push: { grades: grade._id } });
  res.status(201).json(await toSubmissionDto(grade));
}

// Resubmission: comments (an empty string clears them) and added files; a file with the name of
// an existing one replaces it, and the old one is removed only after the save. Stamped again.
export async function update(req, res) {
  const { submission } = req;
  const added = await storeFiles(req, submission);
  const names = added.map((file) => file.filename);
  const replaced = await FileModel.find({ _id: { $in: submission.submissionFiles }, filename: { $in: names } }, "fileId");
  submission.set(req.body);
  submission.submissionFiles.pull(...replaced.map((file) => file._id));
  submission.submissionFiles.push(...added.map((file) => file._id));
  stamp(submission, req.assignment);
  await submission.save();
  await removeFiles(replaced);
  res.json(await toSubmissionDto(submission));
}

// :fileId is the File document id (toFileDto's _id).
export async function removeFile(req, res) {
  const id = req.submission.submissionFiles.find((file) => file.equals(req.params.fileId));
  if (!id) throw new HttpError(404, "File not found in submission");
  req.submission.submissionFiles.pull(id);
  await req.submission.save();
  await removeFiles(await FileModel.find({ _id: id }, "fileId"));
  res.json({ message: "File deleted from submission." });
}
