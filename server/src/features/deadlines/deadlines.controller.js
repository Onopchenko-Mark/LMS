import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { AssignmentModel } from "../../../models/courseSchemas/assignmentSchema.js";
import { GradeModel } from "../../../models/courseSchemas/gradeSchema.js";
import { getCourseRole } from "../../lib/courseRole.js";
import { gradedItems } from "../gradebook/gradebook.service.js";

const DAY = 864e5;
const OVERDUE_DAYS = 7;
const TO_GRADE_LIMIT = 20;

// graded once the student can see the mark (the gradebook's release rules); late: past due with
// nothing handed in.
function statusOf(item, entry, now) {
  if (item.released && entry?.mark != null) return "graded";
  if (entry?.submitted) return "submitted";
  return item.dueDate < now ? "late" : "not started";
}

// The caller's courses by id, with their title and the caller's role: the ones they teach or
// assist in, and unless `students` is false the ones they take; `course` narrows them to one.
async function coursesOf(user, { students = true, course } = {}) {
  const member = [{ instructor: user }, { tas: user }, ...(students ? [{ students: user }] : [])];
  const courses = await CourseModel.find({ $or: member, ...(course && { _id: course }) }, "title instructor tas").lean();
  return new Map(courses.map((c) => [String(c._id), { _id: c._id, title: c.title, role: getCourseRole(c, user) ?? "student" }]));
}
const pageOf = (course, kind, id) =>
  `/${course.role === "student" ? "currentCourses" : "manageCourses"}/${course._id}/${kind === "quiz" ? "quizzes" : "assignments"}/${id}`;

// Every assignment and quiz due in the next `days` days in the caller's courses (optionally one
// course), by due date, with the caller's role there. As a student: their status, and work due in
// the last week that they have not handed in. As staff (instructor, ta): upcoming work only, linked
// to the staff pages.
export async function deadlines(req, res) {
  const { days, course } = req.valid.query;
  const user = req.user._id;
  const courses = await coursesOf(user, { course });
  const { items, entryOf } = await gradedItems({ $in: [...courses.values()].map((c) => c._id) }, user);
  const now = Date.now();
  res.json(items.flatMap((item) => {
    const due = item.dueDate?.getTime();
    if (!(due <= now + days * DAY)) return []; // also no due date
    const c = courses.get(String(item.course));
    const { _id, kind, title, dueDate } = item;
    const base = { _id, kind, title, dueDate, course: { _id: c._id, title: c.title }, url: pageOf(c, kind, _id), role: c.role };
    if (c.role !== "student") return due >= now ? [base] : [];
    const status = statusOf(item, entryOf(item, user), now);
    return due >= now || (status === "late" && due >= now - OVERDUE_DAYS * DAY) ? [{ ...base, status }] : [];
  }));
}

// Staff: per assignment in the courses the caller teaches or assists in, the submissions waiting
// for a mark (handed-in work with no mark) and how many of them were late, newest due date first
// (none last), at most TO_GRADE_LIMIT. Counts only, no names.
export async function toGrade(req, res) {
  const courses = await coursesOf(req.user._id, { students: false });
  const ids = [...courses.values()].map((c) => c._id);
  const counts = await GradeModel.aggregate([
    { $match: { course: { $in: ids }, mark: -1,
      $or: [{ "submissionFiles.0": { $exists: true } }, { submissionComments: { $nin: ["", null] } }] } },
    { $group: { _id: "$assignment", ungraded: { $sum: 1 }, late: { $sum: { $cond: ["$late", 1, 0] } } } },
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c]));
  const assignments = await AssignmentModel.find({ _id: { $in: counts.map((c) => c._id) }, course: { $in: ids } }, "course title dueDate")
    .sort({ dueDate: -1, _id: -1 }).limit(TO_GRADE_LIMIT).lean();
  res.json(assignments.map(({ _id, course, title, dueDate }) => {
    const c = courses.get(String(course));
    const { ungraded, late } = byId.get(String(_id));
    return { _id, title, dueDate, course: { _id: c._id, title: c.title }, url: pageOf(c, "assignment", _id), role: c.role, ungraded, late };
  }));
}
