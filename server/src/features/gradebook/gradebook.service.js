import { AssignmentModel } from "../../../models/courseSchemas/assignmentSchema.js";
import { GradeModel } from "../../../models/courseSchemas/gradeSchema.js";
import { QuizAttemptModel, QuizModel, answersVisible, roundPoints } from "../../../models/courseSchemas/quizSchema.js";
import { UserModel, USER_STAFF } from "../../../models/userSchema.js";
import { getCourseRole } from "../../lib/courseRole.js";

// A source lists one kind of graded item in the courses `course` matches (an id or a query such as
// {$in: ids}) and the entries for those items: every student's, or only `student`'s when given.
// Item: {_id, kind, course, title, total, weight, dueDate, released (students see the marks)}.
// Entry: {item, student, mark (null: not graded), late, submitted, feedback}.
async function assignmentSource(course, student) {
  const [assignments, grades] = await Promise.all([
    AssignmentModel.find({ course }, "course title total weight dueDate released").sort({ _id: 1 }).lean(),
    GradeModel.find({ course, ...(student && { student }) },
      "assignment student mark late submissionComments submissionFiles feedbackComments feedbackFiles").lean(),
  ]);
  return {
    items: assignments.map((a) => ({ ...a, kind: "assignment" })),
    entries: grades.map((g) => {
      // Grading a student who never submitted creates a submission with no files and no comment,
      // dated when graded, so a later due-date change can mark it late: only real work is late.
      const submitted = g.submissionFiles.length > 0 || Boolean(g.submissionComments);
      return {
        item: g.assignment,
        student: g.student,
        mark: g.mark === -1 ? null : g.mark,
        late: submitted && g.late,
        submitted,
        feedback: g.feedbackComments.length + g.feedbackFiles.length > 0,
      };
    }),
  };
}

// A submitted attempt is marked on submit; students see the score once the answers are visible.
async function quizSource(course, student) {
  const [quizzes, attempts] = await Promise.all([
    QuizModel.find({ course }, "course title total weight dueDate released").sort({ _id: 1 }).lean(),
    QuizAttemptModel.find({ course, ...(student && { student }), submittedAt: { $ne: null } }, "quiz student score late").lean(),
  ]);
  const now = Date.now();
  return {
    items: quizzes.map((q) => ({ ...q, kind: "quiz", released: answersVisible(q, now) })),
    entries: attempts.map((a) => ({ item: a.quiz, student: a.student, mark: a.score, late: a.late, submitted: true, feedback: false })),
  };
}
const SOURCES = [assignmentSource, quizSource];

const due = (item) => item.dueDate?.getTime() ?? Number.MAX_SAFE_INTEGER;

// Every graded item in the courses by due date (none last), a lookup of a student's entry, and
// every student with an entry (submission, grade or submitted attempt).
export async function gradedItems(course, student) {
  const parts = await Promise.all(SOURCES.map((source) => source(course, student)));
  const items = parts.flatMap((part) => part.items).sort((a, b) => due(a) - due(b));
  const list = parts.flatMap((part) => part.entries);
  const entries = new Map(list.map((e) => [`${e.item}:${e.student}`, e]));
  return { items, entryOf: (item, student) => entries.get(`${item._id}:${student}`), students: list.map((e) => e.student) };
}

// status: graded, submitted (not graded yet), missing (past due with nothing in) or open.
function toCell(item, entry, showMark, now) {
  const mark = showMark ? (entry?.mark ?? null) : null;
  const submitted = entry?.submitted ?? false;
  const status = mark !== null ? "graded" : submitted ? "submitted" : due(item) < now ? "missing" : "open";
  return { mark, late: entry?.late ?? false, submitted, status };
}

// Over the items whose mark counts (not null): currentGrade is the percent earned of their weight
// (null when they weigh nothing); finalSoFar is the points earned out of 100, so missing or
// ungraded work adds 0. A weight-0 item changes neither.
function totals(items, marks) {
  let points = 0;
  let weight = 0;
  items.forEach((item, k) => {
    if (marks[k] === null) return;
    points += (item.weight * marks[k]) / item.total;
    weight += item.weight;
  });
  return { currentGrade: weight ? (100 * points) / weight : null, finalSoFar: points };
}

// Staff: every enrolled student (by name) x every graded item, with totals over all marks and
// studentTotals over released marks only (what the student sees). Anyone else with an entry
// (left, removed, or now staff) follows by name, flagged withdrawn.
export async function staffGradebook(course, select = USER_STAFF) {
  const { items, entryOf, students: withEntries } = await gradedItems(course._id);
  const isStudent = (id) => getCourseRole(course, id) === "student";
  const former = withEntries.filter((id) => !isStudent(id));
  const users = await UserModel.find({ _id: { $in: [...course.students, ...former] } }, select).sort({ username: 1 }).lean();
  const now = Date.now();
  const rows = users.map(({ _id, username, email }) => {
    const cells = items.map((item) => toCell(item, entryOf(item, _id), true, now));
    const marks = cells.map((cell) => cell.mark);
    const released = marks.map((mark, k) => (items[k].released ? mark : null));
    const withdrawn = !isStudent(_id);
    return { _id, username, email, withdrawn, cells, totals: totals(items, marks), studentTotals: totals(items, released) };
  });
  return { items, students: rows.sort((a, b) => a.withdrawn - b.withdrawn) };
}

// One student: every item with their mark and feedback flag only once released, and totals over those marks.
export async function studentGrades(course, student) {
  const { items, entryOf } = await gradedItems(course._id, student);
  const now = Date.now();
  const rows = items.map((item) => {
    const entry = entryOf(item, student);
    return { ...item, ...toCell(item, entry, item.released, now), feedback: item.released && Boolean(entry?.feedback) };
  });
  return { items: rows, totals: totals(items, rows.map((row) => row.mark)) };
}

// Quoted, and a leading = + - @ tab or CR is defused with ' so a spreadsheet never runs it as a formula.
const csvField = (value) => {
  const text = String(value);
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};
const LABELS = { submitted: "Ungraded", missing: "Missing", open: "" };
const cellText = ({ status, mark, late }) => `${status === "graded" ? roundPoints(mark) : LABELS[status]}${late ? " (late)" : ""}`;
const fixed = (n) => (n === null ? "" : n.toFixed(2));

export function toCsv({ items, students }) {
  const header = ["Student", "Email", "Status", ...items.map((i) => `${i.title} (/${roundPoints(i.total)}, ${i.weight}%)`),
    "Current grade %", "Final so far /100", "Student view: current grade %", "Student view: final so far /100"];
  const rows = students.map((s) => [s.username, s.email ?? "", s.withdrawn ? "Withdrawn" : "Enrolled", ...s.cells.map(cellText),
    fixed(s.totals.currentGrade), fixed(s.totals.finalSoFar), fixed(s.studentTotals.currentGrade), fixed(s.studentTotals.finalSoFar)]);
  return [header, ...rows].map((row) => row.map(csvField).join(",")).join("\r\n") + "\r\n";
}
