import { HttpError } from "../../lib/http-error.js";
import { AssignmentModel } from "../../../models/courseSchemas/assignmentSchema.js";
import { FileModel } from "../../../models/courseSchemas/fileSchema.js";
import { GradeModel } from "../../../models/courseSchemas/gradeSchema.js";
import { storeUploads, linkOrDiscard, mergeFiles, removeFiles, storedBytes, toFileDto } from "../files/files.service.js";

// A submission is a Grade doc. Late work (submitted after the due date) is accepted and flagged,
// never rejected; without a due date nothing is late. markLate applies the same rule.
const isLate = (submissionDate, dueDate) => Boolean(dueDate) && submissionDate > dueDate;
function stamp(grade, { dueDate }) {
  grade.submissionDate = new Date();
  grade.late = isLate(grade.submissionDate, dueDate);
}

// markLate only reaches saved submissions, and the due date may have moved while this request
// uploaded its files: once saved, the flag is checked again against the current due date.
async function restamp(grade) {
  const current = await AssignmentModel.findById(grade.assignment, "dueDate");
  if (!current) return; // deleted meanwhile: nothing to compare with
  grade.late = isLate(grade.submissionDate, current.dueDate);
  if (grade.isModified("late")) await grade.save();
}
export const storeFiles = (req, grade) => storeUploads(req.user._id, req.files, { type: "grade", refId: grade._id });

// A submission holds at most this many files and bytes once new files are merged in
// (a new file replaces a current one of the same name). Checked before anything is stored;
// a request without files (a comment edit) is never refused. Keep the messages in sync.
export const MAX_SUBMISSION_FILES = 10;
export const MAX_SUBMISSION_BYTES = 25 * 1024 * 1024;
async function checkLimits(added, currentIds = []) {
  if (!added.length) return;
  const names = new Set(added.map((f) => f.originalname));
  const kept = (await FileModel.find({ _id: { $in: currentIds } }, "filename fileId")).filter((f) => !names.has(f.filename));
  if (kept.length + added.length > MAX_SUBMISSION_FILES)
    throw new HttpError(413, `A submission can hold at most ${MAX_SUBMISSION_FILES} files.`);
  const bytes = (await storedBytes(kept)) + added.reduce((sum, f) => sum + f.size, 0);
  if (bytes > MAX_SUBMISSION_BYTES) throw new HttpError(413, "A submission can hold at most 25 MB of files.");
}

export async function toSubmissionDto(grade) {
  await grade.populate("submissionFiles feedbackFiles");
  return { ...grade.toObject(), submissionFiles: grade.submissionFiles.map(toFileDto), feedbackFiles: grade.feedbackFiles.map(toFileDto) };
}

// The student's own submission: `locked` once graded (loadOwn refuses changes). Until the
// assignment is released it has no mark or feedback, so it reads as submitted.
const FEEDBACK = ["mark", "feedbackComments", "feedbackFiles", "feedbackDate"];
async function toOwnDto(grade, { released }) {
  const dto = { ...(await toSubmissionDto(grade)), locked: grade.mark !== -1 };
  if (!released) FEEDBACK.forEach((key) => delete dto[key]);
  return dto;
}

// Sets req.submission to the caller's own submission to req.assignment; anyone else's is a 404.
// A graded submission (mark set) is locked: 409.
export async function loadOwn(req, res, next) {
  req.submission = await GradeModel.findOne({ _id: req.params.submissionId, assignment: req.assignment._id, student: req.user._id });
  if (!req.submission) throw new HttpError(404, "Submission not found");
  if (req.submission.mark !== -1) throw new HttpError(409, "This submission has been graded and can no longer be changed.");
  next();
}

export async function get(req, res) {
  const grade = await GradeModel.findOne({ assignment: req.assignment._id, student: req.user._id });
  if (!grade) throw new HttpError(404, "No submission for this assignment");
  res.json(await toOwnDto(grade, req.assignment));
}

// One submission per student and assignment (a concurrent duplicate hits the unique index after
// its uploads, which are then removed); later changes go through PATCH.
export async function create(req, res) {
  const { assignment, user } = req;
  const already = () => new HttpError(409, "You have already submitted this assignment");
  if (await GradeModel.exists({ assignment: assignment._id, student: user._id })) throw already();
  await checkLimits(req.files ?? []);
  // feedbackDate is required by the schema; grading sets it again.
  const grade = new GradeModel({ ...req.body, assignment: assignment._id, course: req.course._id, student: user._id, feedbackDate: new Date() });
  stamp(grade, assignment);
  const stored = await storeFiles(req, grade);
  grade.submissionFiles = stored.map((file) => file._id);
  await linkOrDiscard(stored, () => grade.save()).catch((err) => {
    throw err.code === 11000 ? already() : err;
  });
  await restamp(grade);
  await AssignmentModel.updateOne({ _id: assignment._id }, { $push: { grades: grade._id } });
  res.status(201).json(await toOwnDto(grade, assignment));
}

// Resubmission: comments (an empty string clears them) and added files; a file with the name of
// an existing one replaces it, and the old one is removed only after the save. Stamped again.
export async function update(req, res) {
  const { submission } = req;
  await checkLimits(req.files ?? [], submission.submissionFiles);
  const stored = await storeFiles(req, submission);
  const replaced = await linkOrDiscard(stored, async () => {
    const replaced = await mergeFiles(submission.submissionFiles, stored);
    submission.set(req.body);
    stamp(submission, req.assignment);
    await submission.save();
    return replaced;
  });
  await restamp(submission);
  await removeFiles(replaced);
  res.json(await toOwnDto(submission, req.assignment));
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
