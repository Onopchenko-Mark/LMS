import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { DocumentModel } from "../../../models/documentSchema.js";
import { UserModel, USER_PUBLIC } from "../../../models/userSchema.js";
import { HttpError, duplicateTitleAs } from "../../lib/http-error.js";
import { getCourseRole } from "../../lib/courseRole.js";
import { isDemo, staffUserSelect } from "../../lib/demo.js";
import { limits } from "../../lib/quotas.js";
import { closeCourseDocument } from "../documents/documents.socket.js";
import { logger } from "../../lib/logger.js";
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

// Loads the course populated for `role` (named user selects only), shapes it and adds the role.
// Staff see members' emails unless the viewer is a demo account.
async function courseView(courseId, role, viewerId) {
  const users = isStaff(role) ? await staffUserSelect(viewerId) : USER_PUBLIC;
  const query = CourseModel.findById(courseId).populate("instructor", users);
  if (isStaff(role)) query.populate([{ path: "students", select: users }, { path: "tas", select: users }]);
  if (role) query.populate(["modules", "announcements", { path: "assignments", select: "-grades" }]);
  return { ...toCourseDto(await query.lean(), role), role };
}

// Titles are unique per instructor, so the check never matches (and reveals) other instructors'
// hidden courses. The unique {instructor, title} index answers a request that passed it concurrently.
const titleTaken = () => new HttpError(400, "Course with this title already exists");
async function assertTitleFree(instructor, title, exceptId) {
  if (await CourseModel.exists({ instructor, title, _id: { $ne: exceptId } })) throw titleTaken();
}

// The course's collaborative document shares its id. If it cannot be stored, the course is
// removed again so a retry with the same title works.
export async function createCourse(req, res) {
  if ((await CourseModel.countDocuments({ instructor: req.user._id })) >= limits.maxOwnedCourses)
    throw new HttpError(403, `You can teach at most ${limits.maxOwnedCourses} courses. Delete one before creating another.`);
  await assertTitleFree(req.user._id, req.body.title);
  const course = await CourseModel.create({ ...req.body, instructor: req.user._id }).catch(duplicateTitleAs(titleTaken()));
  try {
    await DocumentModel.create({ _id: String(course._id), course: course._id, title: "Untitled Document", data: "" });
  } catch (err) {
    await deleteCourse(course._id).catch((cleanupErr) =>
      logger.error({ err: cleanupErr, courseId: String(course._id) }, "createCourse: could not remove course after document insert failed"));
    throw err;
  }
  res.status(201).json(course);
}

const listCourses = (filter, role) => CourseModel.find(filter).lean().then((list) => list.map((c) => toCourseDto(c, role)));

export async function listEnrolled(req, res) {
  res.json(await listCourses({ students: req.user._id }, "student"));
}

// "My Courses": the ones the caller teaches or assists in, each with the caller's role.
export async function listManaging(req, res) {
  const me = req.user._id;
  const list = await CourseModel.find({ $or: [{ instructor: me }, { tas: me }] }).lean();
  res.json(list.map((c) => ({ ...c, role: getCourseRole(c, me) })));
}

// Courses in which `id` has no role.
const noRole = (id) => ({ instructor: { $ne: id }, tas: { $ne: id }, students: { $ne: id } });

// Public+Published courses; a signed-in caller does not see the ones they teach, assist in or take.
export async function listPublic(req, res) {
  const id = req.user?._id;
  res.json(await listCourses({ visibility: "Public", status: "Published", ...(id && noRole(id)) }, null));
}

export async function getCourse(req, res) {
  res.json(await courseView(req.course._id, req.courseRole, req.user?._id));
}

// Demo accounts are shared: one visitor must not hide the demo courses from the others until the
// nightly reset by unpublishing them or making them private (the UI disables both controls).
export async function updateCourse(req, res) {
  if (req.body.visibility && req.body.visibility !== req.course.visibility && (await isDemo(req.user._id)))
    throw new HttpError(403, "Demo accounts cannot change a course's visibility.");
  if (req.body.title) await assertTitleFree(req.course.instructor, req.body.title, req.course._id);
  // Document save (not findByIdAndUpdate) so the endDate > startDate validator sees the document.
  const course = await CourseModel.findById(req.course._id);
  await course.set(req.body).save().catch(duplicateTitleAs(titleTaken()));
  res.json(await courseView(course._id, req.courseRole, req.user._id));
}

export async function updateStatus(req, res) {
  if (await isDemo(req.user._id)) throw new HttpError(403, "Demo accounts cannot change a course's status.");
  res.json(await CourseModel.findByIdAndUpdate(req.course._id, { status: req.body.status }, { new: true }));
}

// The demo course must survive until the nightly reset, which also deletes demo users' own courses.
export async function removeCourse(req, res) {
  if (await isDemo(req.user._id)) throw new HttpError(403, "Demo accounts cannot delete courses.");
  await deleteCourse(req.course._id);
  res.status(204).end();
}

const MEMBER_LISTS = { student: "students", ta: "tas" };

// Adds a user (by email) as a student or TA. One role per course: anyone already in it -> 409.
// The write only matches while the user still has no role, so a concurrent add or join cannot
// give them a second one.
export async function addMember(req, res) {
  const { email, role } = req.body;
  const user = await UserModel.findOne({ email }, "_id");
  if (!user) throw new HttpError(404, "No user with this email.");
  const taken = () => new HttpError(409, "This user already has a role in this course.");
  if (getCourseRole(req.course, user._id)) throw taken();
  const { matchedCount } = await CourseModel.updateOne({ _id: req.course._id, ...noRole(user._id) },
    { $addToSet: { [MEMBER_LISTS[role]]: user._id } });
  if (!matchedCount) throw taken();
  res.status(201).json(await courseView(req.course._id, req.courseRole, req.user._id));
}

// Removes a student or TA (from both lists); a former student's submissions stay for the gradebook.
export async function removeMember(req, res) {
  const { userId } = req.params;
  const role = getCourseRole(req.course, userId);
  if (role === "instructor") throw new HttpError(400, "The instructor cannot be removed.");
  if (!role) throw new HttpError(404, "This user is not a member of this course.");
  await CourseModel.updateOne({ _id: req.course._id }, { $pull: { students: userId, tas: userId } });
  closeCourseDocument(req.course._id, userId); // after the $pull, so a new get-document sees it
  res.json(await courseView(req.course._id, req.courseRole, req.user._id));
}

const CANNOT_LEAVE = {
  instructor: "The instructor cannot leave their own course.",
  ta: "A TA cannot leave a course; ask the instructor to remove you.",
};

// A student leaves; their submissions and quiz attempts stay (the gradebook lists them as
// withdrawn) and rejoining a public course makes them a normal student again.
export async function leaveCourse(req, res) {
  if (await isDemo(req.user._id)) throw new HttpError(403, "Demo accounts cannot leave courses.");
  if (CANNOT_LEAVE[req.courseRole]) throw new HttpError(403, CANNOT_LEAVE[req.courseRole]);
  await CourseModel.updateOne({ _id: req.course._id }, { $pull: { students: req.user._id } });
  closeCourseDocument(req.course._id, req.user._id);
  res.status(204).end();
}

export async function joinCourse(req, res) {
  const { course, courseRole } = req;
  if (course.visibility !== "Public") throw new HttpError(400, "This course is not public and cannot be joined directly.");
  if (course.status !== "Published") throw new HttpError(400, "This course is not open for enrollment.");
  const refused = () => new HttpError(409, "You cannot join this course as you are already enrolled or you are the instructor.");
  if (courseRole) throw refused();
  // Matches only while the caller has no role, as in addMember.
  const { matchedCount } = await CourseModel.updateOne({ _id: course._id, ...noRole(req.user._id) },
    { $addToSet: { students: req.user._id } });
  if (!matchedCount) throw refused();
  res.json({ message: "Successfully enrolled in the course!", course: await courseView(course._id, "student") });
}
