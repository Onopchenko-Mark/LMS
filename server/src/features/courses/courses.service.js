import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { AnnouncementModel } from "../../../models/courseSchemas/announcementSchema.js";
import { AssignmentModel } from "../../../models/courseSchemas/assignmentSchema.js";
import { ExerciseModel } from "../../../models/courseSchemas/exerciseSchema.js";
import { FileModel } from "../../../models/courseSchemas/fileSchema.js";
import { GradeModel } from "../../../models/courseSchemas/gradeSchema.js";
import { ModuleModel } from "../../../models/courseSchemas/moduleSchema.js";
import { QuizAttemptModel, QuizModel } from "../../../models/courseSchemas/quizSchema.js";
import { DocumentModel } from "../../../models/documentSchema.js";
import { removeFiles } from "../files/files.service.js";

const CHILDREN = [AnnouncementModel, AssignmentModel, ExerciseModel, GradeModel, ModuleModel, QuizModel, QuizAttemptModel];

// Deletes a course and everything that belongs to it: the children's File records and GridFS
// blobs first (they are found through the children), then the child documents and the shared
// document, and the course last, so a failed run can be retried.
export async function deleteCourse(courseId) {
  const [assignments, grades, modules] = await Promise.all(
    [AssignmentModel, GradeModel, ModuleModel].map((Model) => Model.find({ course: courseId }).distinct("_id"))
  );
  await removeFiles(await FileModel.find({ "location.refId": { $in: [...assignments, ...grades, ...modules] } }, "fileId").lean());
  await Promise.all([
    DocumentModel.deleteMany({ course: courseId }),
    ...CHILDREN.map((Model) => Model.deleteMany({ course: courseId })),
  ]);
  await CourseModel.deleteOne({ _id: courseId });
}
