import { HttpError } from "../../lib/http-error.js";
import { AssignmentModel } from "../../../models/courseSchemas/assignmentSchema.js";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { FileModel } from "../../../models/courseSchemas/fileSchema.js";
import { GradeModel } from "../../../models/courseSchemas/gradeSchema.js";
import { ModuleModel } from "../../../models/courseSchemas/moduleSchema.js";
import { QuizModel } from "../../../models/courseSchemas/quizSchema.js";
import { removeFiles } from "../files/files.service.js";

// The course's assignment and quiz weights share one budget of 100; excludeId leaves out the
// edited item's current weight, which `weight` replaces.
export async function assertWeightWithinLimit(course, weight, excludeId = null) {
  const filter = { course, _id: { $ne: excludeId } };
  const others = (await Promise.all([AssignmentModel, QuizModel].map((Model) => Model.find(filter, "weight")))).flat();
  // Allow float rounding, e.g. 33.3 + 33.3 + 33.4.
  if (others.reduce((sum, a) => sum + a.weight, weight) > 100 + 1e-9)
    throw new HttpError(400, "Total weight of assignments and quizzes cannot exceed 100.");
}

// Weight writes in one course run one at a time, so the budget check and the write it guards
// cannot interleave with another request's. Kept in this process's memory (one backend process,
// like rateLimit.js; a scaled-out backend needs a database lock instead). Returns write()'s result.
const weightQueues = new Map();
export async function writeWithinWeightLimit(course, weight, excludeId, write) {
  const key = String(course);
  const run = (weightQueues.get(key) ?? Promise.resolve()).then(async () => {
    await assertWeightWithinLimit(course, weight, excludeId);
    return write();
  });
  const tail = run.catch(() => {});
  weightQueues.set(key, tail);
  try {
    return await run;
  } finally {
    if (weightQueues.get(key) === tail) weightQueues.delete(key);
  }
}

// Recomputes every submission's late flag: submitted after the due date; never late without one.
export const markLate = ({ _id, dueDate }) =>
  GradeModel.updateMany({ assignment: _id }, [{ $set: { late: dueDate ? { $gt: ["$submissionDate", dueDate] } : false } }]);

// Deletes submissions (Grade docs) matching filter, their File records and GridFS blobs, and
// unlinks them from their assignments. Returns how many were deleted.
export async function deleteGrades(filter) {
  const ids = await GradeModel.find(filter).distinct("_id");
  await removeFiles(await FileModel.find({ "location.refId": { $in: ids } }, "fileId"));
  await GradeModel.deleteMany({ _id: { $in: ids } });
  await AssignmentModel.updateMany({ grades: { $in: ids } }, { $pull: { grades: { $in: ids } } });
  return ids.length;
}

// Deletes assignments with their submissions and files, and unlinks them from the course and its modules.
export async function deleteAssignments(course, ids) {
  await deleteGrades({ course, assignment: { $in: ids } });
  await removeFiles(await FileModel.find({ "location.refId": { $in: ids } }, "fileId"));
  await AssignmentModel.deleteMany({ _id: { $in: ids } });
  await CourseModel.updateOne({ _id: course }, { $pull: { assignments: { $in: ids } } });
  await ModuleModel.updateMany({ course }, { $pull: { activities: { content: { $in: ids } } } });
}
