import mongoose from "mongoose";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { AnnouncementModel } from "../../../models/courseSchemas/announcementSchema.js";
import { AssignmentModel } from "../../../models/courseSchemas/assignmentSchema.js";
import { ExerciseModel } from "../../../models/courseSchemas/exerciseSchema.js";
import { FileModel } from "../../../models/courseSchemas/fileSchema.js";
import { GradeModel } from "../../../models/courseSchemas/gradeSchema.js";
import { ModuleModel } from "../../../models/courseSchemas/moduleSchema.js";
import { DocumentModel } from "../../../models/documentSchema.js";

const CHILDREN = [AnnouncementModel, AssignmentModel, ExerciseModel, GradeModel, ModuleModel];

// Deletes a course and everything that belongs to it: child documents, their File records and
// GridFS blobs, and the course Document. The course goes last, so a failed run can be retried.
export async function deleteCourse(courseId) {
  const [assignments, grades, modules] = await Promise.all(
    [AssignmentModel, GradeModel, ModuleModel].map((Model) => Model.find({ course: courseId }).distinct("_id"))
  );
  const files = await FileModel.find({ "location.refId": { $in: [...assignments, ...grades, ...modules] } }, "fileId").lean();
  const blobIds = files.map((f) => f.fileId);
  const db = mongoose.connection.db;
  await Promise.all([
    db.collection("fs.files").deleteMany({ _id: { $in: blobIds } }),
    db.collection("fs.chunks").deleteMany({ files_id: { $in: blobIds } }),
    FileModel.deleteMany({ _id: { $in: files.map((f) => f._id) } }),
    DocumentModel.deleteOne({ _id: String(courseId) }),
    ...CHILDREN.map((Model) => Model.deleteMany({ course: courseId })),
  ]);
  await CourseModel.deleteOne({ _id: courseId });
}
