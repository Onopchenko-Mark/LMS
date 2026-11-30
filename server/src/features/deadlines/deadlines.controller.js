import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { gradedItems } from "../gradebook/gradebook.service.js";

const DAY = 864e5;
const OVERDUE_DAYS = 7;

// graded once the student can see the mark (the gradebook's release rules); late: past due with
// nothing handed in.
function statusOf(item, entry, now) {
  if (item.released && entry?.mark != null) return "graded";
  if (entry?.submitted) return "submitted";
  return item.dueDate < now ? "late" : "not started";
}

// Every assignment and quiz due in the next `days` days in the courses the caller takes as a
// student (optionally one course), plus work due in the last week that they have not handed in,
// by due date. Staff and non-member courses never match.
export async function deadlines(req, res) {
  const { days, course } = req.valid.query;
  const student = req.user._id;
  const courses = await CourseModel.find({ students: student, ...(course && { _id: course }) }, "title").lean();
  const { items, entryOf } = await gradedItems({ $in: courses.map((c) => c._id) }, student);
  const titles = new Map(courses.map((c) => [String(c._id), c.title]));
  const now = Date.now();
  res.json(items.flatMap((item) => {
    const due = item.dueDate?.getTime();
    const status = statusOf(item, entryOf(item, student), now);
    const shown = due <= now + days * DAY && (due >= now || (status === "late" && due >= now - OVERDUE_DAYS * DAY));
    if (!shown) return [];
    const { _id, kind, title, dueDate } = item;
    const courseId = String(item.course);
    const url = `/currentCourses/${courseId}/${kind === "quiz" ? "quizzes" : "assignments"}/${_id}`;
    return [{ _id, kind, title, dueDate, course: { _id: courseId, title: titles.get(courseId) }, url, status }];
  }));
}
