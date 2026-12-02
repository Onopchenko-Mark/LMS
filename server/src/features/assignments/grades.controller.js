import { HttpError } from "../../lib/http-error.js";
import { getCourseRole } from "../../lib/courseRole.js";
import { staffUserSelect } from "../../lib/demo.js";
import { AssignmentModel } from "../../../models/courseSchemas/assignmentSchema.js";
import { GradeModel } from "../../../models/courseSchemas/gradeSchema.js";
import { linkOrDiscard, mergeFiles, removeFiles } from "../files/files.service.js";
import { storeFiles, toSubmissionDto } from "./submissions.controller.js";
import { deleteGrades } from "./assignments.service.js";

// Every query is scoped by the course in the URL and, below it, by req.assignment.
const scope = (req) => ({ course: req.course._id, assignment: req.assignment._id });

// A student who left the course may have their submissions deleted; an enrolled one may not.
function assertLeft(course, student) {
  if (getCourseRole(course, student) === "student")
    throw new HttpError(403, "The student is still in this course; their submissions cannot be deleted.");
}

// Every submission to the assignment, with its student's name and email (staff only; demo
// accounts get no emails).
export async function list(req, res) {
  const grades = await GradeModel.find(scope(req)).populate("student", await staffUserSelect(req.user._id));
  res.json(await Promise.all(grades.map(toSubmissionDto)));
}

// Feedback comments, files and mark for :studentId's submission. Grading an enrolled student who
// has not submitted creates their submission and links it to the assignment.
export async function grade(req, res) {
  const { submissionId, studentId } = req.params;
  if (req.body.mark > req.assignment.total) throw new HttpError(400, "The mark cannot exceed the assignment's total.");
  const taken = () => new HttpError(409, "This student already has a submission; use its id");
  let grade = await GradeModel.findOne({ ...scope(req), _id: submissionId, student: studentId });
  if (!grade) {
    if (getCourseRole(req.course, studentId) !== "student") throw new HttpError(404, "Student not found in this course");
    if (await GradeModel.exists({ ...scope(req), student: studentId })) throw taken();
    grade = new GradeModel({ ...scope(req), student: studentId, submissionDate: new Date() });
  }
  // A failed save (e.g. a concurrent first submission) removes the feedback files just stored.
  const stored = await storeFiles(req, grade);
  const replaced = await linkOrDiscard(stored, async () => {
    const replaced = await mergeFiles(grade.feedbackFiles, stored);
    grade.set({ ...req.body, feedbackDate: new Date() });
    await grade.save();
    return replaced;
  }).catch((err) => {
    throw err.code === 11000 ? taken() : err;
  });
  await AssignmentModel.updateOne({ _id: req.assignment._id }, { $addToSet: { grades: grade._id } });
  await removeFiles(replaced);
  res.json(await toSubmissionDto(grade));
}

export async function remove(req, res) {
  const grade = await GradeModel.findOne({ ...scope(req), _id: req.params.submissionId }, "student");
  if (!grade) throw new HttpError(404, "Submission not found");
  assertLeft(req.course, grade.student);
  await deleteGrades({ _id: grade._id });
  res.json({ message: "Delete submission: success" });
}

// All of a former student's submissions in this course only.
export async function removeStudent(req, res) {
  assertLeft(req.course, req.params.studentId);
  if (!(await deleteGrades({ course: req.course._id, student: req.params.studentId })))
    throw new HttpError(404, "No submissions found for this student");
  res.json({ message: "Delete student submissions: success" });
}

export async function removeAll(req, res) {
  await deleteGrades(scope(req));
  res.json({ message: "All submissions and files deleted" });
}
