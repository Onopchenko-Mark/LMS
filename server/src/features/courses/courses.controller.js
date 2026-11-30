import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { DocumentModel } from "../../../models/documentSchema.js";
import { UserModel, USER_PUBLIC, USER_STAFF } from "../../../models/userSchema.js";
import { HttpError } from "../../lib/http-error.js";
import { getCourseRole } from "../../lib/courseRole.js";
import { deleteCourse } from "./courses.service.js";

const SUMMARY = ["_id", "title", "description", "visibility", "status", "price", "difficulty", "instructor",
  "prerequisites", "startDate", "endDate", "createdAt", "updatedAt"];
const isStaff = (role) => role === "instructor" || role === "ta";
export const isOpen = (course) => course.visibility === "Public" && course.status === "Published";

// What `role` may see of a course: staff everything, students no member lists,
// non-members (role null) a summary with no members and no content ids.
export function toCourseDto(course, role) {
  if (isStaff(role)) return course;
  if (role) return { ...course, students: undefined, tas: undefined };
  return Object.fromEntries(SUMMARY.map((key) => [key, course[key]]));
}

// Loads the course populated for `role` (named user selects only, C2) and shapes it.
async function courseView(courseId, role) {
  const users = isStaff(role) ? USER_STAFF : USER_PUBLIC;
  const query = CourseModel.findById(courseId).populate("instructor", users);
  if (isStaff(role)) query.populate([{ path: "students", select: users }, { path: "tas", select: users }]);
  if (role) query.populate(["modules", "announcements", { path: "assignments", select: "-grades" }]);
  return toCourseDto(await query.lean(), role);
}

async function assertTitleFree(title, exceptId) {
  if (await CourseModel.exists({ title, _id: { $ne: exceptId } }))
    throw new HttpError(400, "Course with this title already exists");
}

export async function createCourse(req, res) {
  await assertTitleFree(req.body.title);
  const course = await CourseModel.create({ ...req.body, instructor: req.user._id });
  // The course's collaborative document shares its id.
  await DocumentModel.create({ _id: String(course._id), title: "Untitled Document", data: "", owner: String(req.user._id) });
  res.status(201).json(course);
}

const listCourses = (filter, role) => CourseModel.find(filter).lean().then((list) => list.map((c) => toCourseDto(c, role)));

export async function listEnrolled(req, res) {
  res.json(await listCourses({ students: req.user._id }, "student"));
}

export async function listManaging(req, res) {
  res.json(await listCourses({ instructor: req.user._id }, "instructor"));
}

// Public+Published courses; a signed-in caller does not see the ones they teach or take.
export async function listPublic(req, res) {
  const id = req.user?._id;
  res.json(await listCourses({ visibility: "Public", status: "Published", ...(id && { instructor: { $ne: id }, students: { $ne: id } }) }, null));
}

export async function getCourse(req, res) {
  res.json(await courseView(req.course._id, req.courseRole));
}

export async function updateCourse(req, res) {
  if (req.body.title) await assertTitleFree(req.body.title, req.course._id);
  // Document save (not findByIdAndUpdate) so the endDate > startDate validator sees the document.
  const course = await CourseModel.findById(req.course._id);
  await course.set(req.body).save();
  res.json(await courseView(course._id, req.courseRole));
}

export async function updateStatus(req, res) {
  res.json(await CourseModel.findByIdAndUpdate(req.course._id, { status: req.body.status }, { new: true }));
}

export async function removeCourse(req, res) {
  await deleteCourse(req.course._id);
  res.status(204).end();
}

export async function addStudent(req, res) {
  const { studentId } = req.body;
  if (!(await UserModel.exists({ _id: studentId }))) throw new HttpError(400, "Invalid user.");
  const role = getCourseRole(req.course, studentId);
  if (role === "student") throw new HttpError(400, "Student already enrolled in this course.");
  if (role) throw new HttpError(400, "This user already teaches this course.");
  await CourseModel.updateOne({ _id: req.course._id }, { $addToSet: { students: studentId } });
  res.json(await courseView(req.course._id, req.courseRole));
}

export async function removeStudent(req, res) {
  const { studentId } = req.body;
  if (getCourseRole(req.course, studentId) !== "student") throw new HttpError(400, "Student is not enrolled in this course.");
  await CourseModel.updateOne({ _id: req.course._id }, { $pull: { students: studentId } });
  res.json(await courseView(req.course._id, req.courseRole));
}

export async function joinCourse(req, res) {
  const { course, courseRole } = req;
  if (course.visibility !== "Public") throw new HttpError(400, "This course is not public and cannot be joined directly.");
  if (course.status !== "Published") throw new HttpError(400, "This course is not open for enrollment.");
  if (courseRole)
    throw new HttpError(409, "You cannot join this course as you are already enrolled or you are the instructor.");
  const joined = await CourseModel.findByIdAndUpdate(course._id, { $addToSet: { students: req.user._id } }, { new: true });
  // Member lists stay unpopulated ids here: the courses tests count students, and the client ignores the body.
  res.json({ message: "Successfully enrolled in the course!", course: joined });
}
