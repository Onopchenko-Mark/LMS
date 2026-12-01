// The public demo: a course with an instructor, a TA and students, two of them sign-in accounts.
//   npm run demo:seed    creates it when there are no demo users yet
//   npm run demo:reset   deletes everything the demo users touched, then seeds again (nightly in
//                        production, see deploy/deploy.sh)
// Demo data is found by the users' `demo` flag: the courses demo users teach are deleted with
// everything in them (including other users' work there); outside those courses only the demo
// users' own records are removed. Dates are relative to now, so there are always past and upcoming
// deadlines. Uses the database for NODE_ENV, like the server.
import "dotenv/config";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { unlink } from "fs/promises";
import { connectToDatabase, disconnectFromDatabase } from "../src/config/db.js";
import { deleteCourse } from "../src/features/courses/courses.service.js";
import { deleteGrades } from "../src/features/assignments/assignments.service.js";
import { uploadFile } from "../src/features/files/files.service.js";
import { UserModel } from "../models/userSchema.js";
import { DocumentModel } from "../models/documentSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { AnnouncementModel } from "../models/courseSchemas/announcementSchema.js";
import { AssignmentModel } from "../models/courseSchemas/assignmentSchema.js";
import { ExerciseModel } from "../models/courseSchemas/exerciseSchema.js";
import { GradeModel } from "../models/courseSchemas/gradeSchema.js";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";
import { QuizAttemptModel, QuizModel } from "../models/courseSchemas/quizSchema.js";

const command = process.argv[2];
if (!["seed", "reset"].includes(command)) {
  console.error("Usage: node scripts/demo.js seed|reset");
  process.exit(1);
}

// Public by design: the login page signs in with it (client/src/constants/demo.ts).
const PASSWORD = "coursenest-demo";
const DOMAIN = "demo.coursenest.dev";
const ACCOUNTS = { instructor: "Maya Chen", ta: "Leo Martins", student: "Sam Rivera" };
const CLASSMATES = ["Aisha Khan", "Diego Alvarez", "Hannah Schmidt", "Kenji Watanabe", "Olivia Brown", "Tomasz Nowak"];
const PROFILES = new URL("../images/profiles/", import.meta.url);
const idsOf = (docs) => docs.map((d) => d._id);
// 23:59 UTC, `days` from today
const day = (days) => new Date(new Date(Date.now() + days * 864e5).setUTCHours(23, 59, 0, 0));

const SYLLABUS = `# Intro to Programming

Welcome! Over four weeks we go from your first program to writing your own functions.

| Week | Topic | Work |
| --- | --- | --- |
| 1 | Getting started | Assignment 1, FizzBuzz exercise |
| 2 | Variables and types | Quiz 1, Assignment 2 |
| 3 | Control flow | Quiz 2, string exercise |
| 4 | Functions | Assignment 3, Java exercise |

Grading: assignments 60%, quizzes 20%. Late work is accepted and flagged.
`;
const SETUP = `Setting up
1. Install Python 3.12 from python.org.
2. Open a terminal and run: python3 --version
3. Or skip both and use the exercises' in-browser editor.
`;
const CHEATSHEET = `# Python types cheat sheet

- int: 42, float: 3.14, str: "hi", bool: True / False
- type(x) tells you the type of x
- int("7") + 1 == 8, str(7) + "1" == "71"
`;

const MODULES = [
  { title: "Week 1: Getting started", description: "Your first program and how this course works.",
    files: { "syllabus.md": SYLLABUS, "setup.txt": SETUP } },
  { title: "Week 2: Variables and types", description: "Numbers, strings and converting between them.",
    files: { "types-cheatsheet.md": CHEATSHEET } },
  { title: "Week 3: Control flow", description: "if, while and for." },
  { title: "Week 4: Functions", description: "Parameters, return values and testing your code." },
];

const ANNOUNCEMENTS = [
  { by: "instructor", days: -20, title: "Welcome to Intro to Programming!",
    content: "Start with the syllabus in Week 1. Questions go to office hours or the shared course notes." },
  { by: "instructor", days: -4, title: "Assignment 1 marks are out",
    content: "Nice work overall. Read the feedback before starting Assignment 2." },
  { by: "ta", days: -1, title: "Office hours moved to Thursday",
    content: "This week only, office hours are on Thursday at 3 pm." },
];

// Marks are per student, the signed-in demo student first; null: no submission.
const ASSIGNMENTS = [
  { module: 0, title: "Assignment 1: Hello, world", due: -10, total: 10, weight: 15, released: true,
    description: "Write a program that prints a greeting with your name.",
    marks: [9, 10, 8, 7, 9, 6, 10], feedback: "Clear and correct. Watch the spacing in your output." },
  { module: 1, title: "Assignment 2: Temperature converter", due: -2, total: 20, weight: 20, released: false,
    description: "Convert between Celsius and Fahrenheit, rounding to one decimal place.",
    marks: [17, 18, 14, 20, null, 12, 16], feedback: "Good conversions; handle negative input too." },
  { module: 3, title: "Assignment 3: Word counter", due: 5, total: 20, weight: 25, released: false,
    description: "Count the words in a text file and print the five most common ones.", marks: [] },
];

const QUIZZES = [
  { module: 1, title: "Quiz 1: Python basics", due: -5, weight: 10, timeLimit: 15,
    questions: [
      { prompt: "What does print(2 + 3) show?", options: ["23", "5", "2 + 3"], correct: 1, points: 2 },
      { prompt: "Which value is a str?", options: ['"42"', "42", "4.2"], correct: 0, points: 2 },
      { prompt: "What is int(\"7\") + 1?", options: ["71", "Error", "8"], correct: 2, points: 3 },
      { prompt: "Which name is a valid variable?", options: ["2nd", "total_sum", "my-var"], correct: 1, points: 3 },
    ],
    answers: [[1, 0, 2, 1], [1, 0, 2, 0], [1, 2, 2, 1], [0, 0, 2, 1], [1, 0, 1, 1], [1, 0, 2, 1], [2, 0, 2, 0]] },
  { module: 2, title: "Quiz 2: Loops and conditions", due: 3, weight: 10, timeLimit: 20,
    questions: [
      { prompt: "How many times does for i in range(3) run?", options: ["2", "3", "4"], correct: 1, points: 1 },
      { prompt: "Which keyword leaves a loop early?", options: ["stop", "exit", "break"], correct: 2, points: 1 },
    ],
    answers: [] },
];

const EXERCISES = [
  { module: 0, language: "python", title: "FizzBuzz",
    description: "Return \"Fizz\" for multiples of 3, \"Buzz\" for 5, \"FizzBuzz\" for both, else the number.",
    starterCode: 'def fizzbuzz(n):\n    if n % 15 == 0:\n        return "FizzBuzz"\n    if n % 3 == 0:\n        return "Fizz"\n    if n % 5 == 0:\n        return "Buzz"\n    return str(n)',
    testingCode: 'assert [fizzbuzz(n) for n in (3, 5, 15, 7)] == ["Fizz", "Buzz", "FizzBuzz", "7"]\nprint("all tests passed")' },
  { module: 2, language: "javascript", title: "Reverse a string",
    description: "Return the string reversed.",
    starterCode: 'function reverse(s) {\n  return s.split("").reverse().join("");\n}',
    testingCode: 'if (reverse("abc") !== "cba" || reverse("") !== "") throw new Error("reverse failed");\nconsole.log("all tests passed");' },
  // Source-file mode runs the first class, so the starter holds main and calls the tests.
  { module: 3, language: "java", title: "Sum an array",
    description: "Return the sum of the numbers in the array.",
    starterCode: "public class Main {\n  static int sum(int[] xs) {\n    int total = 0;\n    for (int x : xs) total += x;\n    return total;\n  }\n  public static void main(String[] args) { Tests.run(); }\n}",
    testingCode: 'class Tests {\n  static void run() {\n    if (Main.sum(new int[] {1, 2, 3}) != 6) throw new AssertionError("sum failed");\n    System.out.println("all tests passed");\n  }\n}' },
];

// Public courses by the demo instructor that the demo student has not joined, so Explore has
// something to join. Anyone can join them; reset deletes them with everything in them.
const EXPLORE = [
  { title: "Data Structures in Python (Demo)", difficulty: "Intermediate", prerequisites: ["python"],
    description: "Lists, dictionaries, stacks, queues and trees, and when to reach for each one.",
    modules: ["Week 1: Lists and dictionaries", "Week 2: Stacks and queues", "Week 3: Trees"] },
  { title: "Web Basics: HTML, CSS and JavaScript (Demo)", difficulty: "Beginner", prerequisites: ["javascript"],
    description: "Build and style a small website, then make it interactive.",
    modules: ["Week 1: HTML structure", "Week 2: Styling with CSS", "Week 3: Your first script"] },
];

const NOTES = [
  { insert: "Shared course notes" }, { insert: "\n", attributes: { header: 1 } },
  { insert: "Anyone in the course can edit this page live. Add questions for office hours below.\n" },
  { insert: "Is range(3) the same as [0, 1, 2]? (Yes, when you loop over it.)" }, { insert: "\n", attributes: { list: "bullet" } },
  { insert: "Do we lose marks for late work? (No, it is only flagged.)" }, { insert: "\n", attributes: { list: "bullet" } },
];

async function seed() {
  const hash = await bcrypt.hash(PASSWORD, 10);
  const [instructor, ta, student, ...classmates] = await UserModel.create([
    ...Object.entries(ACCOUNTS).map(([role, username]) => ({ username, email: `${role}@${DOMAIN}`, hash, demo: true })),
    ...CLASSMATES.map((username) => ({ username, email: `${username.toLowerCase().replace(" ", ".")}@${DOMAIN}`, demo: true })),
  ]);
  const staff = { instructor, ta };
  const students = [student, ...classmates];
  const course = await CourseModel.create({
    title: "Intro to Programming (Demo)", visibility: "Private", status: "Published", difficulty: "Beginner",
    description: "Learn to program in Python from scratch: variables, control flow and functions, with weekly exercises.",
    instructor, tas: [ta], students, startDate: day(-21), endDate: day(70),
  });
  const ref = { course: course._id };
  await DocumentModel.create({ _id: String(course._id), ...ref, kind: "course", title: "Course notes", data: { ops: NOTES } });

  const modules = await ModuleModel.create(MODULES.map(({ title, description }) => ({ ...ref, title, description })));
  for (const [i, module] of modules.entries()) {
    const files = Object.entries(MODULES[i].files ?? {}).map(([originalname, text]) =>
      uploadFile(instructor._id, { originalname, buffer: Buffer.from(text) }, { type: "module", refId: module._id }));
    module.files = (await Promise.all(files)).map((file) => file._id);
  }
  const announcements = await AnnouncementModel.create(ANNOUNCEMENTS.map(({ by, days, ...a }) =>
    ({ ...a, ...ref, postedBy: staff[by].username, createdAt: day(days) })));

  const assignments = await AssignmentModel.create(ASSIGNMENTS.map(({ due, module, marks, feedback, ...a }) =>
    ({ ...a, ...ref, dueDate: day(due) })));
  const grades = await GradeModel.create(ASSIGNMENTS.flatMap(({ marks, feedback, due }, i) => {
    const marked = day(Math.min(due + 2, -1)); // two days after the deadline, but always before today
    return marks.flatMap((mark, s) => mark === null ? [] : [{
      ...ref, assignment: assignments[i]._id, student: students[s]._id, mark, submissionComments: "Here is my solution.",
      feedbackComments: [{ comment: feedback, date: marked }], submissionDate: day(s === 3 ? due + 1 : due - 1), late: s === 3,
      feedbackDate: marked,
    }]);
  }));
  await Promise.all(assignments.map((a) => a.updateOne({ grades: idsOf(grades.filter((g) => g.assignment.equals(a._id))) })));

  const quizzes = await QuizModel.create(QUIZZES.map(({ due, module, answers, ...q }) => ({ ...q, ...ref, dueDate: day(due) })));
  await QuizAttemptModel.create(QUIZZES.flatMap(({ due, answers }, i) => answers.map((picked, s) => ({
    ...ref, quiz: quizzes[i]._id, student: students[s]._id, startedAt: day(due - 1), submittedAt: day(due - 1), answers: picked,
    score: quizzes[i].questions.reduce((sum, q, k) => sum + (picked[k] === q.correct ? q.points : 0), 0),
  }))));
  const exercises = await ExerciseModel.create(EXERCISES.map(({ module, ...e }) => ({ ...e, ...ref })));

  const activities = [["Assignment", ASSIGNMENTS, assignments], ["Quiz", QUIZZES, quizzes], ["Exercise", EXERCISES, exercises]];
  for (const [type, specs, docs] of activities)
    specs.forEach((spec, i) => modules[spec.module].activities.push({ type, content: docs[i]._id }));
  await Promise.all(modules.map((m) => m.save()));
  await course.updateOne({ modules: idsOf(modules), announcements: idsOf(announcements), assignments: idsOf(assignments),
    quizzes: idsOf(quizzes), exercises: idsOf(exercises) });

  for (const { modules: titles, ...spec } of EXPLORE) {
    const extra = await CourseModel.create({ ...spec, visibility: "Public", status: "Published", instructor,
      startDate: day(7), endDate: day(90) });
    const extraModules = await ModuleModel.create(titles.map((title) => ({ course: extra._id, title })));
    await extra.updateOne({ modules: idsOf(extraModules) });
  }
  return course;
}

// Everything the demo users touched: the courses they teach (with their content), their
// submissions, quiz attempts, notes, memberships, sessions and profile pictures, then the users.
async function reset() {
  const users = await UserModel.find({ demo: true }, "profilePicture").lean();
  const ids = idsOf(users);
  if (!ids.length) return;
  for (const _id of await CourseModel.find({ instructor: { $in: ids } }).distinct("_id")) await deleteCourse(_id);
  await deleteGrades({ student: { $in: ids } });
  await Promise.all([
    QuizAttemptModel.deleteMany({ student: { $in: ids } }),
    DocumentModel.deleteMany({ kind: "note", owner: { $in: ids } }),
    CourseModel.updateMany({ $or: [{ students: { $in: ids } }, { tas: { $in: ids } }] },
      { $pull: { students: { $in: ids }, tas: { $in: ids } } }),
    // connect-mongo stores each session as a JSON string holding session.user._id
    mongoose.connection.collection("sessions").deleteMany({ session: { $regex: `"_id":"(${ids.join("|")})"` } }),
    ...users.filter((u) => u.profilePicture !== "defaultAvatar.png")
      .map((u) => unlink(new URL(u.profilePicture, PROFILES)).catch(() => {})),
  ]);
  await UserModel.deleteMany({ _id: { $in: ids } });
}

await connectToDatabase();
if (command === "reset") await reset();
if (await UserModel.exists({ demo: true })) console.log("Demo data already exists");
else console.log(`Demo course created: ${(await seed())._id}`);
await disconnectFromDatabase();
