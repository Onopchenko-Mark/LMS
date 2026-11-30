import { attachCourse } from "../../middleware/auth.js";
import { HttpError } from "../../lib/http-error.js";
import { FileModel } from "../../../models/courseSchemas/fileSchema.js";
import { ModuleModel } from "../../../models/courseSchemas/moduleSchema.js";
import { AssignmentModel } from "../../../models/courseSchemas/assignmentSchema.js";
import { GradeModel } from "../../../models/courseSchemas/gradeSchema.js";
import { streamFile } from "./files.service.js";

const PARENTS = { module: ModuleModel, assignment: AssignmentModel, grade: GradeModel };

// Access goes through the parent: File -> location -> module, assignment or submission (grade)
// -> its course. Sets req.doc (File), req.parent, req.course and req.courseRole.
export async function loadFile(req, res, next) {
  req.doc = await FileModel.findById(req.params.fileId);
  req.parent = await PARENTS[req.doc?.location.type]?.findById(req.doc.location.refId, "course student assignment feedbackFiles");
  if (!req.parent) throw new HttpError(404, "File not found");
  await attachCourse(req, req.parent.course);
  next();
}

// Members only (requireMember runs first); submission files: the owning student or staff, and
// feedback files reach the student only once the assignment is released (404 until then).
export async function get(req, res) {
  const { doc, parent, courseRole, user } = req;
  if (doc.location.type === "grade" && courseRole === "student") {
    if (String(parent.student) !== String(user._id)) throw new HttpError(403, "You do not have access to this file");
    if (parent.feedbackFiles.some((id) => id.equals(doc._id)) && !(await AssignmentModel.exists({ _id: parent.assignment, released: true })))
      throw new HttpError(404, "File not found");
  }
  await streamFile(doc, res);
}
