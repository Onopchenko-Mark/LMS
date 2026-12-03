// The public demo: a course with an instructor, a TA and students, two of them sign-in accounts,
// and two public courses to join from Explore.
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

// Marks are per student, the signed-in demo student first; null: no submission; -1: handed in,
// waiting for a mark (on the staff's "To grade" list).
const ASSIGNMENTS = [
  { module: 0, title: "Assignment 1: Hello, world", due: -10, total: 10, weight: 15, released: true,
    description: "Write a program that prints a greeting with your name.",
    marks: [9, 10, 8, 7, 9, 6, 10], feedback: "Clear and correct. Watch the spacing in your output." },
  { module: 1, title: "Assignment 2: Temperature converter", due: -2, total: 20, weight: 20, released: false,
    description: "Convert between Celsius and Fahrenheit, rounding to one decimal place.",
    marks: [17, 18, 14, -1, null, -1, 16], feedback: "Good conversions; handle negative input too." },
  { module: 3, title: "Assignment 3: Word counter", due: 5, total: 20, weight: 25, released: false,
    description: "Count the words in a text file and print the five most common ones.", marks: [null, -1, null, null, -1] },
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
    starterCode: 'def fizzbuzz(n):\n    # TODO: return "Fizz", "Buzz", "FizzBuzz" or the number as a string\n    return ""',
    testingCode: 'assert [fizzbuzz(n) for n in (1, 3, 5, 15, 7, 30)] == ["1", "Fizz", "Buzz", "FizzBuzz", "7", "FizzBuzz"]\nprint("all tests passed")' },
  { module: 2, language: "javascript", title: "Reverse a string",
    description: "Return the string reversed.",
    starterCode: 'function reverse(s) {\n  // TODO: return s with its characters in reverse order\n  return s;\n}',
    testingCode: 'if (reverse("abc") !== "cba" || reverse("hello") !== "olleh" || reverse("") !== "") throw new Error("reverse failed");\nconsole.log("all tests passed");' },
  // Source-file mode runs the first class, so the starter holds main and calls the tests.
  { module: 3, language: "java", title: "Sum an array",
    description: "Return the sum of the numbers in the array.",
    starterCode: "public class Main {\n  static int sum(int[] xs) {\n    // TODO: add up the numbers in xs\n    return 0;\n  }\n  public static void main(String[] args) { Tests.run(); }\n}",
    testingCode: 'class Tests {\n  static void run() {\n    if (Main.sum(new int[] {1, 2, 3}) != 6 || Main.sum(new int[] {}) != 0 || Main.sum(new int[] {-4, 4, 5}) != 5)\n      throw new AssertionError("sum failed");\n    System.out.println("all tests passed");\n  }\n}' },
];

// Public courses by the demo instructor that the demo student has not joined, so Explore has
// something to join. Anyone can join them; reset deletes them with everything in them. They are a
// week in and every deadline is ahead, so whoever joins has work coming up and nothing overdue.
const EXPLORE = [
  { course: { title: "Data Structures in Python (Demo)", visibility: "Public", difficulty: "Intermediate", prerequisites: ["python"],
      description: "Lists, dictionaries, stacks, queues and trees, and when to reach for each one.",
      startDate: day(-7), endDate: day(77) },
    notes: [
      { insert: "Data Structures: shared notes" }, { insert: "\n", attributes: { header: 1 } },
      { insert: "Everyone in the course can edit this page. Add what helped you, and questions for the next session.\n" },
      { insert: "A dict lookup is O(1), a list search is O(n): reach for a dict when you look things up by key." }, { insert: "\n", attributes: { list: "bullet" } },
      { insert: "Use collections.deque for a queue; list.pop(0) shifts every other item." }, { insert: "\n", attributes: { list: "bullet" } },
    ],
    modules: [
      { title: "Week 1: Lists and dictionaries", description: "How Python stores sequences and key-value pairs, and what each operation costs.",
        files: { "big-o-cheatsheet.md": `# Big-O cheat sheet

| Operation | list | dict |
| --- | --- | --- |
| Look up by index / key | O(1) | O(1) |
| Search for a value | O(n) | O(n) |
| Append / set a key | O(1) | O(1) |
| Insert at the front | O(n) | - |

Rule of thumb: if you search a list inside a loop, a dict or a set is probably the better structure.
` } },
      { title: "Week 2: Stacks and queues", description: "Last in, first out and first in, first out: the two small structures behind undo, parsing and scheduling.",
        files: { "stacks-and-queues.md": `# Stacks and queues in Python

A stack is a list used from one end:

    stack = []
    stack.append("a")   # push
    stack.pop()         # pop, O(1)

A queue takes from the other end, which a list does slowly. Use a deque:

    from collections import deque
    queue = deque()
    queue.append("a")   # enqueue
    queue.popleft()     # dequeue, O(1)
` } },
      { title: "Week 3: Trees", description: "Hierarchies, binary search trees and walking them recursively.",
        files: { "tree-traversals.md": `# Tree traversals

For a binary tree node with a left and a right child:

- In-order: left, node, right. On a binary search tree this visits the keys in sorted order.
- Pre-order: node, left, right. Good for copying a tree.
- Post-order: left, right, node. Good for deleting one.
- Level-order: row by row, using a queue.
` } },
    ],
    announcements: [
      { by: "instructor", days: -6, title: "Welcome to Data Structures in Python",
        content: "Week 1 is open: read the Big-O cheat sheet, then try the Two sum exercise before starting Assignment 1." },
      { by: "instructor", days: -1, title: "Quiz 1 covers weeks 1 and 2",
        content: "Five questions, 15 minutes, one attempt. The stacks and queues handout has everything you need." },
    ],
    assignments: [
      { module: 0, title: "Assignment 1: Word frequency", due: 6, total: 20, weight: 20,
        description: "Read a text file and print its ten most common words with their counts, using a dictionary. Hand in one .py file." },
      { module: 2, title: "Assignment 2: Binary search tree", due: 20, total: 30, weight: 30,
        description: "Implement insert, contains and an in-order traversal for a binary search tree of integers, with tests for each." },
    ],
    quizzes: [
      { module: 1, title: "Quiz 1: Lists, stacks and queues", due: 10, weight: 10, timeLimit: 15,
        questions: [
          { prompt: "Which operation on a Python list is O(1)?", options: ["insert(0, x)", "append(x)", "x in list"], correct: 1, points: 2 },
          { prompt: "In which order does a stack remove items?", options: ["Last in, first out", "First in, first out", "Smallest first"], correct: 0, points: 2 },
          { prompt: "Which structure suits a print queue?", options: ["Stack", "Dictionary", "Queue"], correct: 2, points: 2 },
          { prompt: "What does d.get(\"k\", 0) return when \"k\" is missing?", options: ["None", "0", "A KeyError"], correct: 1, points: 2 },
          { prompt: "Why use collections.deque for a queue?", options: ["popleft() is O(1)", "It sorts itself", "It cannot grow"], correct: 0, points: 2 },
        ] },
    ],
    exercises: [
      { module: 0, language: "python", title: "Two sum",
        description: "Return the indices of the two numbers that add up to the target, using a dictionary of the numbers seen so far.",
        starterCode: "def two_sum(nums, target):\n    # TODO: remember each number's index in a dict and look up target - n\n    return []",
        testingCode: 'assert two_sum([2, 7, 11, 15], 9) == [0, 1]\nassert two_sum([3, 2, 4], 6) == [1, 2]\nassert two_sum([3, 3], 6) == [0, 1]\nprint("all tests passed")' },
      { module: 1, language: "python", title: "Balanced brackets",
        description: "Return True when every bracket in the text is closed by the right one, in the right order. Use a stack.",
        starterCode: 'def balanced(text):\n    # TODO: push opening brackets on a stack and pop them at the matching closing one\n    return True',
        testingCode: 'assert balanced("([]{})") and balanced("f(x[0])") and balanced("")\nassert not balanced("(]") and not balanced("((") and not balanced(")(")\nprint("all tests passed")' },
    ] },
  { course: { title: "Web Basics: HTML, CSS and JavaScript (Demo)", visibility: "Public", difficulty: "Beginner", prerequisites: ["javascript"],
      description: "Build and style a small website, then make it interactive.",
      startDate: day(-7), endDate: day(77) },
    notes: [
      { insert: "Web Basics: shared notes" }, { insert: "\n", attributes: { header: 1 } },
      { insert: "Everyone in the course can edit this page. Share links and fixes that helped you.\n" },
      { insert: "Open the browser's developer tools with F12 to inspect any element and its box." }, { insert: "\n", attributes: { list: "bullet" } },
      { insert: "A page that looks unstyled usually has a wrong path in its <link> tag." }, { insert: "\n", attributes: { list: "bullet" } },
    ],
    modules: [
      { title: "Week 1: HTML structure", description: "Elements, attributes and the tags that give a page its outline.",
        files: { "html-cheatsheet.md": `# HTML cheat sheet

- <h1> to <h6>: headings, one <h1> per page
- <p>: a paragraph, <a href="...">: a link, <img src="..." alt="...">: an image
- <ul> or <ol> with <li>: lists
- <header>, <nav>, <main>, <section>, <footer>: the page outline

Every page starts with <!doctype html> and has one <head> and one <body>.
` } },
      { title: "Week 2: Styling with CSS", description: "Selectors, the box model and laying out a page with flexbox.",
        files: { "css-box-model.md": `# The CSS box model

Every element is a box. From the inside out: content, padding, border, margin.

    .card {
      padding: 16px;           /* space inside the border */
      border: 1px solid #ccc;
      margin: 24px auto;       /* space outside it */
    }

Add box-sizing: border-box so that width includes the padding and the border.
To put boxes in a row, give their parent display: flex and a gap.
` } },
      { title: "Week 3: Your first script", description: "Variables, functions and reacting to clicks with JavaScript.",
        files: { "javascript-basics.md": `# JavaScript basics

    const button = document.querySelector("#add");
    let count = 0;

    button.addEventListener("click", () => {
      count += 1;
      button.textContent = "Clicked " + count + " times";
    });

- const for values that do not change, let for the ones that do
- querySelector finds an element with a CSS selector
- addEventListener runs your function when the event happens
` } },
    ],
    announcements: [
      { by: "instructor", days: -6, title: "Welcome to Web Basics",
        content: "All you need is a browser and a text editor. Start with the HTML cheat sheet in Week 1." },
      { by: "instructor", days: -2, title: "Show your profile page",
        content: "Once Assignment 1 is handed in, add a link to your page in the shared course notes so others can see it." },
    ],
    assignments: [
      { module: 0, title: "Assignment 1: Personal profile page", due: 8, total: 20, weight: 20,
        description: "Build a one-page profile with a heading, a short bio, a list of interests, an image with alt text and one link. Hand in the .html file." },
      { module: 2, title: "Assignment 2: Interactive to-do list", due: 22, total: 30, weight: 30,
        description: "Add, tick off and delete tasks on a styled page, with the JavaScript in its own file. Hand in the .html, .css and .js files." },
    ],
    quizzes: [
      { module: 1, title: "Quiz 1: HTML and CSS basics", due: 12, weight: 10, timeLimit: 10,
        questions: [
          { prompt: "Which tag holds the page's main heading?", options: ["<head>", "<h1>", "<title>"], correct: 1, points: 2 },
          { prompt: "Which property sets the space inside an element's border?", options: ["padding", "margin", "outline"], correct: 0, points: 2 },
          { prompt: "Which selector matches class=\"card\"?", options: ["#card", "card", ".card"], correct: 2, points: 2 },
          { prompt: "What does display: flex do to an element's children?", options: ["Hides them", "Lays them out in a row or a column", "Makes them bold"], correct: 1, points: 2 },
        ] },
    ],
    exercises: [
      { module: 2, language: "javascript", title: "Count the vowels",
        description: "Return how many vowels (a, e, i, o, u, in either case) the text contains.",
        starterCode: "function countVowels(text) {\n  // TODO: count a, e, i, o and u in either case\n  return 0;\n}",
        testingCode: 'if (countVowels("Hello World") !== 3 || countVowels("AEIOU") !== 5 || countVowels("xyz") !== 0) throw new Error("countVowels failed");\nconsole.log("all tests passed");' },
    ] },
];

const NOTES = [
  { insert: "Shared course notes" }, { insert: "\n", attributes: { header: 1 } },
  { insert: "Anyone in the course can edit this page live. Add questions for office hours below.\n" },
  { insert: "Is range(3) the same as [0, 1, 2]? (Yes, when you loop over it.)" }, { insert: "\n", attributes: { list: "bullet" } },
  { insert: "Do we lose marks for late work? (No, it is only flagged.)" }, { insert: "\n", attributes: { list: "bullet" } },
];

const INTRO = {
  course: { title: "Intro to Programming (Demo)", visibility: "Private", difficulty: "Beginner",
    description: "Learn to program in Python from scratch: variables, control flow and functions, with weekly exercises.",
    startDate: day(-21), endDate: day(70) },
  notes: NOTES, modules: MODULES, announcements: ANNOUNCEMENTS, assignments: ASSIGNMENTS, quizzes: QUIZZES, exercises: EXERCISES,
};

// One published course with its shared document and all its content. Marks and quiz answers are per
// student, in the order of `students`.
async function addCourse(c, staff, { tas = [], students = [] } = {}) {
  const { instructor } = staff;
  const course = await CourseModel.create({ ...c.course, status: "Published", instructor, tas, students });
  const ref = { course: course._id };
  await DocumentModel.create({ _id: String(course._id), ...ref, title: "Course notes", data: { ops: c.notes } });

  const modules = await ModuleModel.create(c.modules.map(({ title, description }) => ({ ...ref, title, description })));
  for (const [i, module] of modules.entries()) {
    const files = Object.entries(c.modules[i].files ?? {}).map(([originalname, text]) =>
      uploadFile(instructor._id, { originalname, buffer: Buffer.from(text) }, { type: "module", refId: module._id }));
    module.files = (await Promise.all(files)).map((file) => file._id);
  }
  const announcements = await AnnouncementModel.create(c.announcements.map(({ by, days, ...a }) =>
    ({ ...a, ...ref, postedBy: staff[by].username, createdAt: day(days) })));

  const assignments = await AssignmentModel.create(c.assignments.map(({ due, module, marks, feedback, ...a }) =>
    ({ ...a, ...ref, dueDate: day(due) })));
  const grades = await GradeModel.create(c.assignments.flatMap(({ marks = [], feedback, due }, i) => {
    const marked = day(Math.min(due + 2, -1)); // two days after the deadline, but always before today
    // Handed in the day before the deadline (student 3 the day after, late), never after yesterday
    return marks.flatMap((mark, s) => mark === null ? [] : [{
      ...ref, assignment: assignments[i]._id, student: students[s]._id, mark, submissionComments: "Here is my solution.",
      feedbackComments: mark === -1 ? [] : [{ comment: feedback, date: marked }],
      submissionDate: day(Math.min(s === 3 ? due + 1 : due - 1, -1)), late: s === 3, feedbackDate: marked,
    }]);
  }));
  await Promise.all(assignments.map((a) => a.updateOne({ grades: idsOf(grades.filter((g) => g.assignment.equals(a._id))) })));

  const quizzes = await QuizModel.create(c.quizzes.map(({ due, module, answers, ...q }) => ({ ...q, ...ref, dueDate: day(due) })));
  await QuizAttemptModel.create(c.quizzes.flatMap(({ due, answers = [] }, i) => answers.map((picked, s) => ({
    ...ref, quiz: quizzes[i]._id, student: students[s]._id, startedAt: day(due - 1), submittedAt: day(due - 1), answers: picked,
    score: quizzes[i].questions.reduce((sum, q, k) => sum + (picked[k] === q.correct ? q.points : 0), 0),
  }))));
  const exercises = await ExerciseModel.create(c.exercises.map(({ module, ...e }) => ({ ...e, ...ref })));

  const activities = [["Assignment", c.assignments, assignments], ["Quiz", c.quizzes, quizzes], ["Exercise", c.exercises, exercises]];
  for (const [type, specs, docs] of activities)
    specs.forEach((spec, i) => modules[spec.module].activities.push({ type, content: docs[i]._id }));
  await Promise.all(modules.map((m) => m.save()));
  await course.updateOne({ modules: idsOf(modules), announcements: idsOf(announcements), assignments: idsOf(assignments),
    quizzes: idsOf(quizzes), exercises: idsOf(exercises) });
  return course;
}

async function seed() {
  const hash = await bcrypt.hash(PASSWORD, 10);
  const [instructor, ta, student, ...classmates] = await UserModel.create([
    ...Object.entries(ACCOUNTS).map(([role, username]) => ({ username, email: `${role}@${DOMAIN}`, hash, demo: true })),
    ...CLASSMATES.map((username) => ({ username, email: `${username.toLowerCase().replace(" ", ".")}@${DOMAIN}`, demo: true })),
  ]);
  const staff = { instructor, ta };
  const course = await addCourse(INTRO, staff, { tas: [ta], students: [student, ...classmates] });
  for (const spec of EXPLORE) await addCourse(spec, staff);
  return course;
}

// Everything the demo users touched: their sessions, the courses they teach (with their content),
// their submissions, quiz attempts, memberships and profile pictures, then the users. The accounts
// are locked first (signin needs a hash) and swept again once deleted, so nothing a demo user does
// while this runs survives. Courses whose instructor no longer exists (left by earlier runs) go
// too: only this script deletes users, so an account-deletion feature must handle its courses.
async function reset() {
  const users = await UserModel.find({ demo: true }, "profilePicture").lean();
  const ids = idsOf(users);
  if (!ids.length) return;
  await UserModel.updateMany({ _id: { $in: ids } }, { $unset: { hash: "" } });
  await sweep(ids);
  await UserModel.deleteMany({ _id: { $in: ids } });
  await sweep(ids);
  for (const _id of await CourseModel.find({ instructor: { $nin: await UserModel.distinct("_id") } }).distinct("_id"))
    await deleteCourse(_id);
  await Promise.all(users.filter((u) => u.profilePicture !== "defaultAvatar.png")
    .map((u) => unlink(new URL(u.profilePicture, PROFILES)).catch(() => {})));
}

// Idempotent, so it runs both before and after the users are deleted. Sessions go first so no
// new request is authenticated while the courses are collected.
async function sweep(ids) {
  // connect-mongo stores each session as a JSON string holding session.user._id
  await mongoose.connection.collection("sessions").deleteMany({ session: { $regex: `"_id":"(${ids.join("|")})"` } });
  for (const _id of await CourseModel.find({ instructor: { $in: ids } }).distinct("_id")) await deleteCourse(_id);
  await deleteGrades({ student: { $in: ids } });
  await Promise.all([
    QuizAttemptModel.deleteMany({ student: { $in: ids } }),
    CourseModel.updateMany({ $or: [{ students: { $in: ids } }, { tas: { $in: ids } }] },
      { $pull: { students: { $in: ids }, tas: { $in: ids } } }),
  ]);
}

await connectToDatabase();
if (command === "reset") await reset();
if (await UserModel.exists({ demo: true })) console.log("Demo data already exists");
else console.log(`Demo course created: ${(await seed())._id}`);
await disconnectFromDatabase();
