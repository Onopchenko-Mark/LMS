import { HttpError } from "../../lib/http-error.js";
import { AssignmentModel } from "../../../models/courseSchemas/assignmentSchema.js";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { FileModel } from "../../../models/courseSchemas/fileSchema.js";
import { GradeModel } from "../../../models/courseSchemas/gradeSchema.js";
import { removeFiles } from "../files/files.service.js";

// The course's weights may total at most 100; excludeId leaves out the edited assignment's
// current weight, which `weight` replaces.
export async function assertWeightWithinLimit(course, weight, excludeId = null) {
  const others = await AssignmentModel.find({ course, _id: { $ne: excludeId } }, "weight");
  // Allow float rounding, e.g. 33.3 + 33.3 + 33.4.
  if (others.reduce((sum, a) => sum + a.weight, weight) > 100 + 1e-9)
    throw new HttpError(400, "Total assignment weight cannot exceed 100.");
}

// Deletes assignments with their submissions (Grade docs), the File records and GridFS blobs of
// both, and unlinks them from the course.
export async function deleteAssignments(course, ids) {
  const grades = await GradeModel.find({ course, assignment: { $in: ids } }).distinct("_id");
  await removeFiles(await FileModel.find({ "location.refId": { $in: [...ids, ...grades] } }, "fileId"));
  await GradeModel.deleteMany({ _id: { $in: grades } });
  await AssignmentModel.deleteMany({ _id: { $in: ids } });
  await CourseModel.updateOne({ _id: course }, { $pull: { assignments: { $in: ids } } });
}
