// Step 11a (assignments CRUD): members read, the instructor writes, students never see
// submission ids (C6), the weight cap leaves out the edited assignment and answers once (H8),
// weight 0 and empty fields are saved (RC7), and deletes leave no submission, File doc or
// GridFS blob. Step 11b (submissions): only enrolled students submit (C8), each one reaches only
// their own submission (C6), late work is accepted and flagged, files are replaced and removed
// without orphans. Step 11c (grades): staff list and grade submissions (H8), also as multipart
// and for a student with no submission; only the instructor deletes, and only a former student's
// submissions in this course (C7) with their files. Phase 3 step 1b: due dates are Dates (a
// date-only one ends at 23:59:59.999 UTC-12), late flags follow due date changes, a graded
// submission is locked, one submission per student (unique index), and the migration script.
// Phase 3 step 2: staff release grades per assignment; until then the student sees no mark or
// feedback and cannot fetch feedback files.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import mongoose from "mongoose";
import { once } from "events";
import { createServer } from "http";
import { spawn } from "child_process";
import { createApp } from "../src/app.js";
import { client, failOnce, session } from "./setup.js";
import { MAX_SUBMISSION_BYTES, MAX_SUBMISSION_FILES } from "../src/features/assignments/submissions.controller.js";
import { AssignmentModel } from "../models/courseSchemas/assignmentSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";
import { GradeModel } from "../models/courseSchemas/gradeSchema.js";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
const VALID = "17cb4c27783821d9764a1c2d"; // well-formed, matches no document
const A = "/api/assignments";
const f = {};
const fill = (path) => path.replace(/:(\w+)/g, (_, k) => f[k]);
const call = (who, method, path) => f[who].agent[method.toLowerCase()](fill(path));
const ok = async (req, status = 200) => {
  const res = await req;
  expect(res.status, res.text).to.equal(status);
  return res.body;
};
const create = (fields, status = 201) => ok(call("instructor", "POST", `${A}/:courseId`).send({ total: 10, ...fields }), status);
const patch = (body, status) => ok(call("instructor", "PATCH", `${A}/:courseId/:assignmentId`).send(body), status);
const getAssignment = (who = "instructor") => ok(call(who, "GET", `${A}/:courseId/:assignmentId`));

async function newUser(name) {
  const agent = request.agent(server);
  await ok(agent.post("/api/signup").send({ username: `asg_${name}`, email: `asg_${name}@test.com`, password: "pw123456" }), 201);
  return { agent, id: (await ok(agent.get("/api/session"))).user._id };
}
// Grade docs left under the given assignments; File docs and GridFS files/chunks left of the tracked blobs.
async function leftovers(ids) {
  const db = mongoose.connection.db;
  return {
    grades: await GradeModel.countDocuments({ assignment: { $in: ids } }),
    docs: await FileModel.countDocuments({ fileId: { $in: f.blobs } }),
    blobs: await db.collection("fs.files").countDocuments({ _id: { $in: f.blobs } }),
    chunks: await db.collection("fs.chunks").countDocuments({ files_id: { $in: f.blobs } }),
  };
}
// A submission with one file through the submit route; its blobs are tracked.
async function submitTo(assignmentId) {
  await ok(call("student", "POST", `${A}/submit/:courseId/${assignmentId}`).attach("files", Buffer.from("mine"), "s.txt"), 201);
  const grade = await GradeModel.findOne({ assignment: assignmentId, student: f.student.id });
  f.blobs.push(...(await FileModel.find({ "location.refId": { $in: [assignmentId, grade._id] } }).distinct("fileId")));
  return grade;
}

describe("assignments feature", () => {
  before(async () => {
    for (const who of ["instructor", "student", "ta", "outsider"]) f[who] = await newUser(who);
    f.courseId = (await ok(call("instructor", "POST", "/api/courses").send({ title: "asg_course", visibility: "Public", status: "Published" }), 201))._id;
    await ok(call("student", "POST", "/api/courses/:courseId/join"));
    await CourseModel.updateOne({ _id: f.courseId }, { tas: [f.ta.id] });
    f.assignmentId = (
      await ok(
        call("instructor", "POST", `${A}/:courseId`)
          .field("title", "asg_1").field("total", "100").field("weight", "60").field("dueDate", "2027-01-01")
          .attach("files", Buffer.from("spec"), "spec.txt"),
        201
      )
    )._id;
    f.blobs = [];
    f.gradeId = String((await submitTo(f.assignmentId))._id);
  });
  after(() => server.close());

  describe("access", () => {
    for (const [who, method, path, status] of [
      ["student", "GET", "/:courseId", 200], ["ta", "GET", "/:courseId/:assignmentId", 200],
      ["outsider", "GET", "/:courseId", 403], ["outsider", "GET", "/:courseId/:assignmentId", 403],
      ["student", "POST", "/:courseId", 403], ["ta", "PATCH", "/:courseId/:assignmentId", 403],
      ["student", "PATCH", "/editFiles/:courseId/:assignmentId", 403], ["outsider", "DELETE", "/:courseId", 403],
    ])
      it(`${who} ${method} ${path} -> ${status}`, async () => {
        await ok(call(who, method, A + path).send({ title: "asg_tampered", total: 1 }), status);
        expect(await AssignmentModel.countDocuments({ course: f.courseId })).to.equal(1);
      });

    it("anonymous -> 401; a missing assignment or course -> 404", async () => {
      expect((await request.agent(server).get(fill(`${A}/:courseId`))).status).to.equal(401);
      expect((await ok(call("instructor", "GET", `${A}/:courseId/${VALID}`), 404)).message).to.equal("Assignment not found");
      expect((await ok(call("instructor", "GET", `${A}/${VALID}`), 404)).message).to.equal("Course not found");
    });

    it("C6: students get no submission ids; staff get unpopulated ids", async () => {
      for (const res of [await call("student", "GET", `${A}/:courseId`), await call("student", "GET", `${A}/:courseId/:assignmentId`)]) {
        expect(res.text).to.include(f.assignmentId).and.not.include(f.gradeId);
        expect([res.body].flat()[0]).to.not.have.property("grades");
      }
      for (const who of ["instructor", "ta"]) expect((await getAssignment(who)).grades).to.deep.equal([f.gradeId]);
      expect((await ok(call("instructor", "GET", `${A}/:courseId`)))[0].grades).to.deep.equal([f.gradeId]);
    });
  });

  describe("writes", () => {
    it("create: files are DTOs; a missing title -> 400, a taken one -> 409", async () => {
      const asg = await getAssignment("student");
      expect([asg.title, asg.total, asg.weight, asg.dueDate]).to.deep.equal(["asg_1", 100, 60, "2027-01-02T11:59:59.999Z"]);
      expect(asg.files.map((x) => [x.filename, x.url])).to.deep.equal([["spec.txt", `/api/files/${asg.files[0]._id}`]]);
      expect((await create({ title: " " }, 400)).message).to.equal("Missing assignment title or total mark.");
      expect((await create({ title: "asg_1" }, 409)).message).to.equal("Assignment with title 'asg_1' already exists");
      expect((await create({ title: "asg_x", total: -1 }, 400)).message).to.equal("The total mark must be greater than 0.");
    });

    it("a unique {course, title} index backs the 409: a create or rename that loses the race gets the assignment message", async () => {
      await AssignmentModel.createIndexes();
      expect((await AssignmentModel.create({ course: f.courseId, title: "asg_1", total: 1 }).catch((e) => e)).code).to.equal(11000);
      const res = await Promise.all([1, 2].map(() => call("instructor", "POST", `${A}/:courseId`).send({ title: "asg_race", total: 10, weight: 0 })));
      expect(res.map((r) => r.status).sort()).to.deep.equal([201, 409]);
      expect(res.find((r) => r.status === 409).body.message).to.equal("Assignment with title 'asg_race' already exists");
      const race = res.find((r) => r.status === 201).body._id;
      AssignmentModel.exists = async () => null; // the index has to answer
      try {
        const taken = "Assignment with title 'asg_1' already exists";
        expect((await create({ title: "asg_1" }, 409)).message).to.equal(taken);
        expect((await ok(call("instructor", "PATCH", `${A}/:courseId/${race}`).send({ title: "asg_1" }), 409)).message).to.equal(taken);
      } finally {
        delete AssignmentModel.exists;
      }
      expect((await AssignmentModel.find({ course: f.courseId }).sort({ _id: 1 })).map((a) => a.title)).to.deep.equal(["asg_1", "asg_race"]);
      await ok(call("instructor", "DELETE", `${A}/:courseId/${race}`));
    });

    it("H8: weight overflow plus another error answers once and the server stays up", async () => {
      expect((await create({ weight: 150 }, 400)).message).to.equal("Missing assignment title or total mark.");
      expect((await create({ title: "asg_1", weight: 50 }, 409)).message).to.include("already exists");
      expect((await create({ title: "asg_x", weight: 41 }, 400)).message).to.equal("Total weight of assignments and quizzes cannot exceed 100.");
      expect((await request.agent(server).get("/api/session")).status).to.be.below(500);
      expect(await AssignmentModel.countDocuments({ course: f.courseId })).to.equal(1);
    });

    it("the weight cap leaves out the edited assignment's own weight", async () => {
      f.secondId = (await create({ title: "asg_2", weight: 30 }))._id;
      const ui = { title: "asg_1", description: "new", dueDate: "2027-02-02", total: 100 }; // what CourseAssignment sends
      expect(await patch({ ...ui, weight: 60 })).to.include({ weight: 60, description: "new" });
      expect((await patch({ ...ui, weight: 71 }, 400)).message).to.equal("Total weight of assignments and quizzes cannot exceed 100.");
      expect(await patch({ ...ui, weight: 70 })).to.include({ weight: 70 });
      expect((await patch({ title: "asg_2" }, 409)).message).to.include("already exists");
    });

    it("PATCH saves weight 0 and clears the description and due date; the rest is kept", async () => {
      await patch({ weight: 0, description: "", dueDate: "" });
      expect(await getAssignment()).to.include({ title: "asg_1", total: 100, weight: 0, description: "", dueDate: null });
      await patch({ title: "" }, 400);
    });

    it("more than 5 files -> 400 with the limit and nothing is created or stored", async () => {
      const six = (req) => {
        for (let i = 1; i <= 6; i++) req.attach("files", Buffer.from(String(i)), `${i}.txt`);
        return req;
      };
      const limit = "You can upload up to 5 files at a time.";
      const docs = () => FileModel.countDocuments({ "location.refId": f.assignmentId });
      const before = await docs();
      const createSix = call("instructor", "POST", `${A}/:courseId`).field("title", "asg_six").field("total", "10");
      expect((await ok(six(createSix), 400)).message).to.equal(limit);
      expect(await AssignmentModel.countDocuments({ course: f.courseId, title: "asg_six" })).to.equal(0);
      expect((await ok(six(call("instructor", "PATCH", `${A}/editFiles/:courseId/:assignmentId`)), 400)).message).to.equal(limit);
      expect(await docs()).to.equal(before);
    });

    it("re-uploading a name replaces that file; deleting a file removes it", async () => {
      const editFiles = `${A}/editFiles/:courseId/:assignmentId`;
      const [old] = (await getAssignment()).files;
      await ok(call("instructor", "PATCH", editFiles).attach("files", Buffer.from("b"), "b.txt").attach("files", Buffer.from("v2"), "spec.txt"));
      f.blobs.push(...(await FileModel.find({ "location.refId": f.assignmentId }).distinct("fileId")));
      const files = Object.fromEntries((await getAssignment()).files.map((x) => [x.filename, x]));
      expect(Object.keys(files)).to.have.members(["spec.txt", "b.txt"]);
      expect((await call("student", "GET", files["spec.txt"].url).buffer(true)).text).to.equal("v2");
      expect(await FileModel.exists({ _id: old._id })).to.equal(null);
      await ok(call("instructor", "PATCH", editFiles), 400);
      await ok(call("instructor", "DELETE", `${editFiles}/${files["b.txt"]._id}`));
      expect((await getAssignment()).files.map((x) => x.filename)).to.deep.equal(["spec.txt"]);
      await ok(call("instructor", "DELETE", `${editFiles}/${files["b.txt"]._id}`), 404);
    });

    it("deleting an assignment removes its submissions and every file, and its module activities", async () => {
      // The API never links assignments to modules (the demo seed does), so link them directly.
      f.modId = (await ok(call("instructor", "POST", "/api/modules/:courseId").field("title", "asg_mod"), 201))._id;
      const linked = (ids) => ids.map((content) => ({ type: "Assignment", content }));
      await ModuleModel.updateOne({ _id: f.modId }, { $push: { activities: linked([f.assignmentId, f.secondId]) } });
      const elsewhere = await ModuleModel.create({ title: "asg_elsewhere", course: VALID, activities: linked([f.assignmentId]) });
      await ok(call("instructor", "DELETE", `${A}/:courseId/:assignmentId`));
      expect(await leftovers([f.assignmentId])).to.deep.equal({ grades: 0, docs: 0, blobs: 0, chunks: 0 });
      expect((await CourseModel.findById(f.courseId)).assignments.map(String)).to.deep.equal([f.secondId]);
      expect((await ModuleModel.findById(f.modId)).activities.map((a) => String(a.content))).to.deep.equal([f.secondId]);
      expect((await ModuleModel.findById(elsewhere._id)).activities).to.have.length(1);
      const [mod] = await ok(call("student", "GET", "/api/modules/:courseId"));
      expect(mod.activities.map((a) => a.content?._id)).to.deep.equal([f.secondId]);
    });

    it("a failed upload or link step on create leaves no assignment or file and frees its title and weight", async () => {
      const gridCounts = () => Promise.all([FileModel.countDocuments(), ...["files", "chunks"].map((c) => mongoose.connection.db.collection(`fs.${c}`).countDocuments())]);
      const before = await gridCounts();
      const post = () => call("instructor", "POST", `${A}/:courseId`).field("title", "asg_fail").field("total", "10").field("weight", "70")
        .attach("files", Buffer.from("a"), "a.txt");
      await failOnce(FileModel, "create", () => ok(post().attach("files", Buffer.from("b"), "b.txt"), 500), 2);
      await failOnce(CourseModel, "updateOne", () => ok(post(), 500));
      expect([await AssignmentModel.exists({ title: "asg_fail" }), await gridCounts()]).to.deep.equal([null, before]);
      const { _id } = await ok(post(), 201);
      expect((await CourseModel.findById(f.courseId)).assignments.map(String)).to.deep.equal([f.secondId, _id]);
    });

    it("DELETE all leaves nothing; a second one -> 404", async () => {
      await submitTo(f.secondId);
      await ok(call("instructor", "DELETE", `${A}/:courseId`));
      expect(await leftovers([f.secondId])).to.deep.equal({ grades: 0, docs: 0, blobs: 0, chunks: 0 });
      expect((await CourseModel.findById(f.courseId)).assignments).to.have.length(0);
      expect((await ModuleModel.findById(f.modId)).activities).to.have.length(0);
      await ok(call("instructor", "DELETE", `${A}/:courseId`), 404);
    });
  });
});

describe("submissions", () => {
  const S = `${A}/submit/:courseId`;
  const today = new Date().toISOString().slice(0, 10);
  const newAssignment = async (title, dueDate) => (await create({ title, dueDate }))._id;
  const submit = (who, assignmentId, status = 201) =>
    ok(call(who, "POST", `${S}/${assignmentId}`).field("submissionComments", `by ${who}`).attach("files", Buffer.from(who), "work.txt"), status);
  const blobsOf = async (grade) => FileModel.find({ _id: { $in: grade.submissionFiles } }).distinct("fileId");

  before(async () => {
    for (const who of ["classmate", "other"]) f[who] = await newUser(who);
    await ok(call("classmate", "POST", "/api/courses/:courseId/join"));
    f.otherCourse = (await ok(call("other", "POST", "/api/courses").send({ title: "asg_other", visibility: "Public", status: "Published" }), 201))._id;
    f.otherAsg = (await ok(call("other", "POST", `${A}/${f.otherCourse}`).send({ title: "asg_o", total: 1 }), 201))._id;
    f.subAsg = await newAssignment("asg_sub", today);
    f.sub = await submit("student", f.subAsg);
  });

  it("C8: only enrolled students submit; staff, outsiders and other courses' assignments are refused", async () => {
    expect((await request.agent(server).post(fill(`${S}/${f.subAsg}`))).status).to.equal(401);
    for (const who of ["outsider", "instructor", "ta"]) await submit(who, f.subAsg, 403);
    await submit("student", f.otherAsg, 404);
    await ok(call("student", "GET", `${S}/${VALID}`), 404);
    expect(await GradeModel.countDocuments({ assignment: f.subAsg })).to.equal(1);
    expect((await AssignmentModel.findById(f.subAsg)).grades.map(String)).to.deep.equal([f.sub._id]);
  });

  it("create returns file DTOs, is not late before the due day ends, and a second one -> 409", async () => {
    expect(f.sub).to.include({ submissionComments: "by student", late: false, student: f.student.id });
    expect(f.sub.submissionFiles.map((x) => [x.filename, x.url])).to.deep.equal([["work.txt", `/api/files/${f.sub.submissionFiles[0]._id}`]]);
    await submit("student", f.subAsg, 409);
    expect((await ok(call("student", "GET", `${S}/${f.subAsg}`)))._id).to.equal(f.sub._id);
  });

  it("C6: a classmate gets only their own submission and cannot touch another's", async () => {
    await ok(call("classmate", "GET", `${S}/${f.subAsg}`), 404);
    const mine = await submit("classmate", f.subAsg);
    expect((await ok(call("classmate", "GET", `${S}/${f.subAsg}`)))._id).to.equal(mine._id);
    const theirs = `${S}/${f.subAsg}/${f.sub._id}`;
    await ok(call("classmate", "PATCH", theirs).send({ submissionComments: "asg_tampered" }), 404);
    await ok(call("classmate", "DELETE", `${theirs}/${f.sub.submissionFiles[0]._id}`), 404);
    expect((await GradeModel.findById(f.sub._id)).submissionComments).to.equal("by student");
  });

  it("submission files: the owner and staff read them, a classmate or outsider does not", async () => {
    const { url } = f.sub.submissionFiles[0];
    for (const [who, status] of [["student", 200], ["instructor", 200], ["ta", 200], ["classmate", 403], ["outsider", 403]])
      expect((await call(who, "GET", url)).status, who).to.equal(status);
  });

  it("late work is accepted and flagged; with no due date it never is", async () => {
    expect((await submit("student", await newAssignment("asg_past", "2020-01-01"))).late).to.equal(true);
    expect((await submit("student", await newAssignment("asg_none", ""))).late).to.equal(false);
  });

  it("resubmit: same-name files replace, comments can be cleared, and the stamp and late flag are renewed", async () => {
    const path = `${S}/${f.subAsg}/${f.sub._id}`;
    const oldBlobs = await blobsOf(await GradeModel.findById(f.sub._id));
    await ok(call("instructor", "PATCH", `${A}/:courseId/${f.subAsg}`).send({ dueDate: "2020-01-01" }));
    const res = await ok(call("student", "PATCH", path).field("submissionComments", "").attach("files", Buffer.from("v2"), "work.txt").attach("files", Buffer.from("b"), "b.txt"));
    expect(res).to.include({ submissionComments: "", late: true });
    expect(new Date(res.submissionDate)).to.be.above(new Date(f.sub.submissionDate));
    const files = Object.fromEntries(res.submissionFiles.map((x) => [x.filename, x]));
    expect(Object.keys(files)).to.have.members(["work.txt", "b.txt"]);
    expect((await call("student", "GET", files["work.txt"].url).buffer(true)).text).to.equal("v2");
    expect(await mongoose.connection.db.collection("fs.files").countDocuments({ _id: { $in: oldBlobs } })).to.equal(0);
    expect((await ok(call("student", "PATCH", path).send({}))).submissionComments).to.equal("");
    await ok(call("student", "PATCH", path).send({ submissionComments: 5 }), 400);

    f.blobs = await blobsOf(await GradeModel.findById(f.sub._id));
    await ok(call("student", "DELETE", `${path}/${files["b.txt"]._id}`));
    await ok(call("student", "DELETE", `${path}/${files["b.txt"]._id}`), 404);
    const left = await leftovers([]);
    expect([left.docs, left.blobs]).to.deep.equal([1, 1]);
    expect((await ok(call("student", "GET", `${S}/${f.subAsg}`))).submissionFiles.map((x) => x.filename)).to.deep.equal(["work.txt"]);
  });
});

describe("failed saves leave no uploads", () => {
  const S = `${A}/submit/:courseId`;
  const counts = () => Promise.all([FileModel.countDocuments(), ...["files", "chunks"].map((c) => mongoose.connection.db.collection(`fs.${c}`).countDocuments())]);
  // Lets a request pass the "already exists" check, as a concurrent one would.
  async function racing(fn) {
    GradeModel.exists = async () => null;
    try {
      return await fn();
    } finally {
      delete GradeModel.exists;
    }
  }
  before(() => GradeModel.createIndexes());

  it("a racing duplicate first submission or first grade is a 409 and leaves no files", async () => {
    const before = await counts();
    const res = await racing(() => ok(call("student", "POST", `${S}/${f.subAsg}`).attach("files", Buffer.from("dup"), "dup.txt"), 409));
    expect(res.message).to.equal("You have already submitted this assignment");
    const graded = await racing(() =>
      ok(call("instructor", "PATCH", `${A}/grades/:courseId/${f.subAsg}/${VALID}/${f.student.id}`).attach("files", Buffer.from("fb"), "fb.txt"), 409));
    expect(graded.message).to.equal("This student already has a submission; use its id");
    expect(await counts()).to.deep.equal(before);
  });

  it("a failed resubmission save removes the new upload and keeps the old file", async () => {
    const before = await counts();
    const path = `${S}/${f.subAsg}/${f.sub._id}`;
    await failOnce(GradeModel.prototype, "save", () => ok(call("student", "PATCH", path).attach("files", Buffer.from("v3"), "work.txt"), 500));
    expect(await counts()).to.deep.equal(before);
    const [file] = (await ok(call("student", "GET", `${S}/${f.subAsg}`))).submissionFiles;
    expect((await call("student", "GET", file.url).buffer(true)).text).to.equal("v2");
  });

  it("a failed second upload removes the first and saves no submission", async () => {
    const asg = (await create({ title: "asg_upload_fail" }))._id;
    const before = await counts();
    const post = () => call("student", "POST", `${S}/${asg}`).attach("files", Buffer.from("1"), "1.txt").attach("files", Buffer.from("2"), "2.txt");
    await failOnce(FileModel, "create", () => ok(post(), 500), 2);
    expect([await GradeModel.countDocuments({ assignment: asg }), await counts()]).to.deep.equal([0, before]);
  });
});

describe("submission limits", () => {
  const S = `${A}/submit/:courseId`;
  const MiB = 1024 * 1024;
  const FILES = `A submission can hold at most ${MAX_SUBMISSION_FILES} files.`;
  const BYTES = "A submission can hold at most 25 MB of files.";
  // A fresh student in the course, so the shared ones keep their rate-limit budget.
  const student = async (name) => {
    f[name] = await newUser(name);
    await ok(call(name, "POST", "/api/courses/:courseId/join"));
    return name;
  };
  const send = (req, files) => files.reduce((r, [name, size]) => r.attach("files", Buffer.alloc(size), name), req);
  const post = (who, files, status = 201) => ok(send(call(who, "POST", `${S}/${f.limAsg}`), files), status);
  const patch = (who, files, status = 200, id = f[`${who}Sub`]) => ok(send(call(who, "PATCH", `${S}/${f.limAsg}/${id}`), files), status);
  const named = (prefix) => [1, 2, 3, 4, 5].map((i) => [`${prefix}${i}.txt`, 1]);
  const stored = (who) => FileModel.countDocuments({ uploadedBy: f[who].id });

  before(async () => {
    f.limAsg = (await create({ title: "asg_limits" }))._id;
  });

  it(`a submission holds at most ${MAX_SUBMISSION_FILES} files; a same-name file replaces and does not count`, async () => {
    const who = await student("lim_files");
    f[`${who}Sub`] = (await post(who, named("a")))._id;
    expect((await patch(who, named("b"))).submissionFiles).to.have.length(10);
    expect((await patch(who, [["c1.txt", 1]], 413)).message).to.equal(FILES);
    expect([await stored(who), (await GradeModel.findById(f[`${who}Sub`])).submissionFiles.length]).to.deep.equal([10, 10]);
    const old = await FileModel.findOne({ uploadedBy: f[who].id, filename: "a1.txt" });
    expect((await patch(who, [["a1.txt", 2]])).submissionFiles).to.have.length(10);
    expect(await mongoose.connection.db.collection("fs.files").countDocuments({ _id: old.fileId })).to.equal(0);
  });

  it("a submission holds at most 25 MB; create is capped too", async function () {
    this.timeout(30000);
    expect(MAX_SUBMISSION_BYTES).to.equal(25 * MiB);
    const who = await student("lim_bytes");
    f[`${who}Sub`] = (await post(who, [["x1.bin", 8 * MiB], ["x2.bin", 8 * MiB], ["x3.bin", 8 * MiB]]))._id;
    expect((await patch(who, [["y.bin", 2 * MiB]], 413)).message).to.equal(BYTES);
    expect(await stored(who)).to.equal(3);
    await patch(who, [["z.bin", 1000]]);
    await patch(who, [["x1.bin", 8 * MiB]]);
    const late = await student("lim_create");
    expect((await post(late, [1, 2, 3, 4].map((i) => [`w${i}.bin`, 7 * MiB]), 413)).message).to.equal(BYTES);
    expect([await GradeModel.countDocuments({ assignment: f.limAsg, student: f[late].id }), await stored(late)]).to.deep.equal([0, 0]);
  });

  it("a comment-only edit is never refused by the cap", async () => {
    const who = await student("lim_legacy");
    f[`${who}Sub`] = (await post(who, named("a")))._id;
    await patch(who, named("b"));
    const extra = await FileModel.create({ filename: "extra.txt", uploadedBy: f[who].id, location: { type: "grade", refId: f[`${who}Sub`] }, fileId: new mongoose.Types.ObjectId() });
    await GradeModel.updateOne({ _id: f[`${who}Sub`] }, { $push: { submissionFiles: extra._id } });
    expect((await ok(call(who, "PATCH", `${S}/${f.limAsg}/${f[`${who}Sub`]}`).send({ submissionComments: "ok" }))).submissionComments).to.equal("ok");
    expect((await patch(who, [["z.txt", 1]], 413)).message).to.equal(FILES);
  });

  it("submit and resubmit are limited to 30 a user per 10 minutes; refused checks do not count", async () => {
    const [who, other, stray] = [await student("lim_rate"), await student("lim_rate2"), await student("lim_rate3")];
    f[`${who}Sub`] = (await post(who, []))._id;
    for (let i = 0; i < 29; i++) await patch(who, []);
    expect((await patch(who, [["late.txt", 1]], 429)).message).to.equal("Too many submissions, try again in a few minutes");
    expect(await stored(who)).to.equal(0);
    f[`${other}Sub`] = (await post(other, []))._id;
    await patch(other, []);
    for (let i = 0; i < 31; i++) await patch(stray, [], 404, VALID);
    await post(stray, []);
  });
});

describe("due dates and submission rules", () => {
  const S = `${A}/submit/:courseId`;
  const due = async (assignmentId) => (await AssignmentModel.findById(assignmentId)).dueDate?.toISOString() ?? null;
  const lateFlags = async (assignmentId) => (await GradeModel.find({ assignment: assignmentId }).sort({ _id: 1 })).map((g) => g.late);
  const setDue = (assignmentId, dueDate, status) => ok(call("instructor", "PATCH", `${A}/:courseId/${assignmentId}`).send({ dueDate }), status);

  before(async () => {
    f.dAsg = (await create({ title: "asg_due", dueDate: "2999-01-01T12:00:00+02:00" }))._id;
    for (const who of ["student", "classmate"]) f[`${who}Due`] = await ok(call(who, "POST", `${S}/${f.dAsg}`).attach("files", Buffer.from(who), "w.txt"), 201);
  });

  it("accepts ISO date-times with an offset and date-only days; null or \"\" clears; anything else -> 400", async () => {
    expect(await due(f.dAsg)).to.equal("2999-01-01T10:00:00.000Z");
    for (const [sent, stored] of [["2027-03-01", "2027-03-02T11:59:59.999Z"], ["2027-03-01T08:30:00.000Z", "2027-03-01T08:30:00.000Z"], [null, null], ["", null]]) {
      await setDue(f.dAsg, sent);
      expect(await due(f.dAsg), String(sent)).to.equal(stored);
    }
    for (const bad of ["2027-02-30", "2027-03-01T08:30:00", "tomorrow", 5])
      expect((await setDue(f.dAsg, bad, 400)).message, String(bad)).to.equal("Invalid due date");
    expect((await create({ title: "asg_bad_due", dueDate: "soon" }, 400)).message).to.equal("Invalid due date");
    expect((await create({ title: "asg_no_due" })).dueDate).to.equal(null);
  });

  it("changing the due date recomputes late for every submission; other edits leave it", async () => {
    const day = 864e5;
    for (const [dueDate, flags] of [[new Date(Date.now() - day).toISOString(), [true, true]], ["", [false, false]], ["2020-01-01", [true, true]], [new Date(Date.now() + day).toISOString(), [false, false]]]) {
      await setDue(f.dAsg, dueDate);
      expect(await lateFlags(f.dAsg), dueDate).to.deep.equal(flags);
    }
    const at = f.studentDue.submissionDate; // submitted exactly at the due date: not late
    await GradeModel.updateOne({ _id: f.classmateDue._id }, { submissionDate: Date.parse(at) + 1000 });
    await setDue(f.dAsg, at);
    expect(await lateFlags(f.dAsg)).to.deep.equal([false, true]);
    await GradeModel.updateMany({ assignment: f.dAsg }, { late: false });
    await ok(call("instructor", "PATCH", `${A}/:courseId/${f.dAsg}`).send({ title: "asg_due", description: "same date" }));
    expect(await lateFlags(f.dAsg)).to.deep.equal([false, false]);
  });

  it("a due date moved while a submission is stored decides its late flag", async () => {
    const day = 864e5;
    const inDays = (days) => new Date(Date.now() + days * day).toISOString();
    // The instructor moves the due date just before the student's first save of a Grade.
    const movedOnSave = async (assignmentId, dueDate, send) => {
      const save = GradeModel.prototype.save;
      GradeModel.prototype.save = async function (...args) {
        GradeModel.prototype.save = save;
        await setDue(assignmentId, dueDate);
        return save.apply(this, args);
      };
      try {
        return await send();
      } finally {
        GradeModel.prototype.save = save;
      }
    };
    const stored = async (assignmentId) => (await GradeModel.findOne({ assignment: assignmentId, student: f.student.id })).late;
    const post = (assignmentId) => ok(call("student", "POST", `${S}/${assignmentId}`).attach("files", Buffer.from("w"), "w.txt"), 201);
    const extended = (await create({ title: "asg_race_ext", dueDate: inDays(-1) }))._id;
    expect((await movedOnSave(extended, inDays(1), () => post(extended))).late).to.equal(false);
    expect(await stored(extended)).to.equal(false);
    const shortened = (await create({ title: "asg_race_short", dueDate: inDays(1) }))._id;
    const sub = await movedOnSave(shortened, inDays(-1), () => post(shortened));
    expect([sub.late, await stored(shortened)]).to.deep.equal([true, true]);
    const resubmit = () => ok(call("student", "PATCH", `${S}/${shortened}/${sub._id}`).send({ submissionComments: "again" }));
    expect((await movedOnSave(shortened, inDays(1), resubmit)).late).to.equal(false);
    expect(await stored(shortened)).to.equal(false);
  });

  it("a graded submission is locked for the student; an ungraded one is not", async () => {
    const path = `${S}/${f.dAsg}/${f.studentDue._id}`;
    const fileId = f.studentDue.submissionFiles[0]._id;
    await ok(call("student", "PATCH", path).send({ submissionComments: "still open" }));
    await ok(call("instructor", "PATCH", `${A}/grades/:courseId/${f.dAsg}/${f.studentDue._id}/${f.student.id}`).send({ feedbackComments: "notes only" }));
    await ok(call("student", "PATCH", path).send({ submissionComments: "still open after feedback" }));
    await ok(call("ta", "PATCH", `${A}/grades/:courseId/${f.dAsg}/${f.studentDue._id}/${f.student.id}`).send({ mark: 0 }));
    const locked = "This submission has been graded and can no longer be changed.";
    expect((await ok(call("student", "PATCH", path).attach("files", Buffer.from("late"), "x.txt"), 409)).message).to.equal(locked);
    expect((await ok(call("student", "DELETE", `${path}/${fileId}`), 409)).message).to.equal(locked);
    const sub = await GradeModel.findById(f.studentDue._id);
    expect([sub.submissionComments, sub.submissionFiles.map(String)]).to.deep.equal(["still open after feedback", [fileId]]);
    expect(await FileModel.countDocuments({ "location.refId": f.studentDue._id, filename: "x.txt" })).to.equal(0);
  });

  it("one submission per student and assignment: a second POST -> 409, a direct insert hits the unique index", async () => {
    await ok(call("student", "POST", `${S}/${f.dAsg}`), 409);
    await GradeModel.createIndexes();
    const copy = { assignment: f.dAsg, course: f.courseId, student: f.student.id, submissionDate: new Date(), feedbackDate: new Date() };
    expect((await GradeModel.create(copy).catch((e) => e)).code).to.equal(11000);
  });
});

describe("migrate-due-dates script", function () {
  this.timeout(20000);
  const uri = new URL(process.env.MONGO_URI_TEST);
  uri.pathname += "_migrate";
  const db = client.db(uri.pathname.slice(1));
  const migrate = async () => {
    const child = spawn(process.execPath, ["scripts/migrate-due-dates.js"], {
      cwd: new URL("..", import.meta.url),
      env: { ...process.env, NODE_ENV: "test", MONGO_URI_TEST: uri.href },
    });
    let out = "";
    child.stdout.on("data", (chunk) => (out += chunk));
    const [code] = await once(child, "close");
    return [code, out.trim()];
  };
  const already = new Date("2027-05-05T05:05:00Z");
  before(() =>
    db.collection("assignments").insertMany(
      ["2027-01-01", "", "2027-02-01T10:00:00.000Z", "junk", already].map((dueDate, i) => ({ title: `m${i}`, dueDate }))
    ));
  after(() => db.dropDatabase());

  it("converts string due dates with the date-only rule, and a second run changes nothing", async () => {
    expect(await migrate()).to.deep.equal([0, "Converted 4 due date(s)"]);
    const dates = (await db.collection("assignments").find().sort({ title: 1 }).toArray()).map((a) => a.dueDate);
    expect(dates).to.deep.equal([new Date("2027-01-02T11:59:59.999Z"), null, new Date("2027-02-01T10:00:00.000Z"), null, already]);
    expect(await migrate()).to.deep.equal([0, "Converted 0 due date(s)"]);
  });
});

describe("grades", () => {
  const G = `${A}/grades/:courseId`;
  const FEEDBACK = ["mark", "feedbackComments", "feedbackFiles", "feedbackDate"];
  const grade = (who, submissionId, studentId) => call(who, "PATCH", `${G}/${f.gAsg}/${submissionId}/${studentId}`);
  const del = (path, status) => ok(call("instructor", "DELETE", A + path), status);
  const blobsOf = async (filter) => FileModel.find({ "location.refId": { $in: await GradeModel.find(filter).distinct("_id") } }).distinct("fileId");

  before(async () => {
    f.gAsg = (await create({ title: "asg_g" }))._id; // total 10
    f.gSub = await ok(call("student", "POST", `${A}/submit/:courseId/${f.gAsg}`).attach("files", Buffer.from("x"), "work.txt"), 201);
  });

  it("only staff list and grade, only the instructor deletes; other courses' assignments -> 404", async () => {
    expect((await request.agent(server).get(fill(`${G}/${f.gAsg}`))).status).to.equal(401);
    expect((await request.agent(server).patch(fill(`${G}/${f.gAsg}/${f.gSub._id}/${f.student.id}`))).status).to.equal(401);
    for (const who of ["student", "outsider"]) await ok(call(who, "GET", `${G}/${f.gAsg}`), 403);
    for (const who of ["student", "outsider"]) await ok(grade(who, f.gSub._id, f.student.id).send({ mark: 1 }), 403);
    for (const path of [`/gradesAll/:courseId/${f.gAsg}`, `/grades/:courseId/${f.gAsg}/${f.gSub._id}`, `/grades/:courseId/${f.student.id}`])
      await ok(call("ta", "DELETE", A + path), 403);
    await ok(call("other", "GET", `${A}/grades/${f.otherCourse}/${f.gAsg}`), 404);
    await ok(call("other", "DELETE", `${A}/gradesAll/${f.otherCourse}/${f.gAsg}`), 404);
    expect(await GradeModel.findById(f.gSub._id)).to.include({ mark: -1 });
  });

  it("a TA grades like the instructor", async () => {
    expect(await ok(grade("ta", f.gSub._id, f.student.id).send({ mark: 3 }))).to.include({ mark: 3 });
    await ok(grade("ta", f.gSub._id, f.student.id).send({ mark: 11 }), 400);
    await GradeModel.updateOne({ _id: f.gSub._id }, { mark: -1, feedbackComments: [] });
  });

  it("the grading drawer: a multipart decimal mark and comment; the zero id grades a student with no submission", async () => {
    const res = await ok(grade("ta", f.gSub._id, f.student.id).field("mark", "7.5").field("feedbackComments", "Good"));
    expect([res.mark, res.feedbackComments.map((c) => c.comment)]).to.deep.equal([7.5, ["Good"]]);
    expect((await ok(call("instructor", "GET", `${G}/${f.gAsg}`)))[0]).to.include({ mark: 7.5 });
    await ok(grade("ta", "0".repeat(24), f.outsider.id).field("mark", "1"), 404);
    await GradeModel.updateOne({ _id: f.gSub._id }, { mark: -1, feedbackComments: [] });
  });

  it("staff remove a mark: \"\" or null makes the submission ungraded and unlocks it", async () => {
    const own = () => ok(call("student", "GET", `${A}/submit/:courseId/${f.gAsg}`));
    expect(await ok(grade("ta", f.gSub._id, f.student.id).send({ mark: 7 }))).to.include({ mark: 7 });
    expect(await own()).to.include({ locked: true });
    expect(await ok(grade("ta", f.gSub._id, f.student.id).field("mark", ""))).to.include({ mark: -1 });
    expect(await GradeModel.findById(f.gSub._id)).to.include({ mark: -1 });
    expect(await own()).to.include({ locked: false });
    await ok(call("student", "PATCH", `${A}/submit/:courseId/${f.gAsg}/${f.gSub._id}`).send({ submissionComments: "again" }));
    for (const cleared of [null, ""]) {
      await ok(grade("instructor", f.gSub._id, f.student.id).send({ mark: 4 }));
      expect(await ok(grade("instructor", f.gSub._id, f.student.id).send({ mark: cleared }))).to.include({ mark: -1 });
    }
    await GradeModel.updateOne({ _id: f.gSub._id }, { mark: -1, feedbackComments: [], submissionComments: "" });
  });

  it("an absent mark is unchanged and the ungraded sentinel is not a mark", async () => {
    const mine = () => grade("instructor", f.gSub._id, f.student.id);
    await ok(mine().send({ mark: 5 }));
    expect(await ok(mine().send({ feedbackComments: "only notes" }))).to.include({ mark: 5 });
    for (const req of [mine().send({ mark: -1 }), mine().field("mark", "-1")])
      expect((await ok(req, 400)).message).to.equal("The mark cannot be negative.");
    expect((await ok(mine().send({ mark: "abc" }), 400)).message).to.equal("Invalid mark");
    expect(await ok(mine().send({ mark: 0 }))).to.include({ mark: 0 });
    await GradeModel.updateOne({ _id: f.gSub._id }, { mark: -1, feedbackComments: [] });
  });

  it("H8: staff get every submission with its student and file DTOs", async () => {
    for (const who of ["instructor", "ta"]) {
      const list = await ok(call(who, "GET", `${G}/${f.gAsg}`));
      expect(list.map((s) => [s._id, s.student, s.submissionFiles])).to.deep.equal([
        [f.gSub._id, { _id: f.student.id, username: "asg_student", email: "asg_student@test.com" }, f.gSub.submissionFiles],
      ]);
    }
  });

  it("feedback as JSON or as multipart with files; the mark is capped by the total", async () => {
    const mine = () => grade("instructor", f.gSub._id, f.student.id);
    expect(await ok(mine().send({ feedbackComments: [{ comment: "Nice" }], mark: 8 }))).to.include({ mark: 8 });
    expect((await ok(mine().send({ mark: 11 }), 400)).message).to.equal("The mark cannot exceed the assignment's total.");
    await ok(mine().send({ feedbackComments: [{ comment: " " }] }), 400);
    await ok(mine().field("feedbackComments", "See file").attach("files", Buffer.from("v1"), "fb.txt"));
    const res = await ok(mine().attach("files", Buffer.from("v2"), "fb.txt"));
    f.fbUrl = res.feedbackFiles[0].url;
    const own = () => ok(call("student", "GET", `${A}/submit/:courseId/${f.gAsg}`));
    expect((await ok(call("student", "GET", `${A}/:courseId/${f.gAsg}`))).released).to.equal(false);
    expect(await own()).to.include({ _id: f.gSub._id, locked: true }).and.not.have.any.keys(...FEEDBACK);
    expect((await call("student", "GET", f.fbUrl)).status).to.equal(404);
    expect((await call("student", "GET", f.gSub.submissionFiles[0].url)).status).to.equal(200);
    await ok(call("instructor", "PATCH", `${A}/:courseId/${f.gAsg}/release`).send({ released: true }));
    const seen = await own();
    expect([seen.mark, seen.feedbackComments.map((c) => c.comment)]).to.deep.equal([8, ["See file"]]);
    expect(seen.feedbackFiles).to.have.length(1).and.deep.equal(res.feedbackFiles);
    expect((await call("student", "GET", seen.feedbackFiles[0].url).buffer(true)).text).to.equal("v2");
    expect((await call("classmate", "GET", seen.feedbackFiles[0].url)).status).to.equal(403);
    expect(await FileModel.countDocuments({ "location.refId": f.gSub._id })).to.equal(2);
  });

  it("the total cannot be lowered below a mark already given; equal, higher, unchanged and ungraded are fine", async () => {
    const edit = (body, status) => ok(call("instructor", "PATCH", `${A}/:courseId/${f.gAsg}`).send(body), status);
    expect((await edit({ total: 7, title: "asg_g_renamed" }, 400)).message).to.equal(
      "The total cannot be lower than a mark already given (8).",
    );
    expect(await AssignmentModel.findById(f.gAsg)).to.include({ total: 10, title: "asg_g" });
    expect(await edit({ total: 8 })).to.include({ total: 8 });
    expect(await edit({ total: 10 })).to.include({ total: 10 });
    // Legacy data with a mark above the total: resending the same total is not blocked.
    await AssignmentModel.updateOne({ _id: f.gAsg }, { total: 5 });
    expect(await edit({ total: 5, title: "asg_g" })).to.include({ total: 5 });
    await AssignmentModel.updateOne({ _id: f.gAsg }, { total: 10 });
    // Ungraded submissions never block a lower total.
    await GradeModel.updateOne({ _id: f.gSub._id }, { mark: -1 });
    expect(await edit({ total: 1 })).to.include({ total: 1 });
    await edit({ total: 10 });
    await GradeModel.updateOne({ _id: f.gSub._id }, { mark: 8 });
  });

  it("grade release: only staff toggle it; unreleasing hides the mark and feedback again", async () => {
    const path = `${A}/:courseId/${f.gAsg}/release`;
    expect((await request.agent(server).patch(fill(path)).send({ released: false })).status).to.equal(401);
    for (const who of ["student", "outsider"]) await ok(call(who, "PATCH", path).send({ released: false }), 403);
    await ok(call("other", "PATCH", `${A}/${f.otherCourse}/${f.gAsg}/release`).send({ released: false }), 404);
    expect((await ok(call("ta", "PATCH", path).send({ released: "no" }), 400)).message).to.equal("Send released as true or false.");
    expect((await ok(call("student", "GET", `${A}/:courseId/${f.gAsg}`))).released).to.equal(true);
    expect((await ok(call("ta", "PATCH", path).send({ released: false }))).released).to.equal(false);
    const own = await ok(call("student", "GET", `${A}/submit/:courseId/${f.gAsg}`));
    expect(own).to.include({ locked: true, late: false }).and.not.have.any.keys(...FEEDBACK);
    expect((await call("student", "GET", f.fbUrl)).status).to.equal(404);
    expect((await ok(call("ta", "GET", `${G}/${f.gAsg}`)))[0]).to.include({ mark: 8 });
    expect((await ok(call("instructor", "PATCH", path).send({ released: true }))).released).to.equal(true);
    expect((await ok(call("student", "GET", `${A}/submit/:courseId/${f.gAsg}`))).mark).to.equal(8);
    expect((await call("student", "GET", f.fbUrl)).status).to.equal(200);
  });

  it("grading a student with no submission creates and links it; a non-student -> 404", async () => {
    const made = await ok(grade("instructor", VALID, f.classmate.id).field("mark", "5").attach("files", Buffer.from("fb"), "fb.txt"));
    expect(made).to.include({ mark: 5, student: f.classmate.id, submissionComments: "" });
    expect((await AssignmentModel.findById(f.gAsg)).grades.map(String)).to.deep.equal([f.gSub._id, made._id]);
    await ok(call("classmate", "POST", `${A}/submit/:courseId/${f.gAsg}`), 409);
    await ok(grade("instructor", VALID, f.classmate.id).send({ mark: 1 }), 409);
    for (const who of ["outsider", "ta"]) await ok(grade("instructor", VALID, f[who].id).send({ mark: 1 }), 404);
    expect(await GradeModel.countDocuments({ assignment: f.gAsg })).to.equal(2);
  });

  it("C7: deletes only a former student's submissions in this course, with their files", async () => {
    await del(`/grades/:courseId/${f.gAsg}/${f.gSub._id}`, 403);
    await del(`/grades/:courseId/${f.student.id}`, 403);
    await ok(call("student", "POST", `/api/courses/${f.otherCourse}/join`));
    await ok(call("student", "POST", `${A}/submit/${f.otherCourse}/${f.otherAsg}`), 201);
    await ok(call("instructor", "DELETE", `/api/courses/:courseId/members/${f.student.id}`));
    f.blobs = await blobsOf({ course: f.courseId, student: f.student.id });
    await del(`/grades/:courseId/${f.gAsg}/${f.gSub._id}`);
    expect((await AssignmentModel.findById(f.gAsg)).grades.map(String)).to.not.include(f.gSub._id);
    await del(`/grades/:courseId/${f.student.id}`);
    await del(`/grades/:courseId/${f.student.id}`, 404);
    const count = (course) => GradeModel.countDocuments({ student: f.student.id, course });
    expect([await count(f.courseId), await count(f.otherCourse)]).to.deep.equal([0, 1]);
    expect(await leftovers([])).to.deep.equal({ grades: 0, docs: 0, blobs: 0, chunks: 0 });
  });

  it("DELETE all of an assignment's submissions leaves nothing", async () => {
    f.blobs = await blobsOf({ assignment: f.gAsg });
    expect(f.blobs).to.have.length(1);
    await del(`/gradesAll/:courseId/${f.gAsg}`);
    expect(await leftovers([f.gAsg])).to.deep.equal({ grades: 0, docs: 0, blobs: 0, chunks: 0 });
    expect((await AssignmentModel.findById(f.gAsg)).grades).to.have.length(0);
  });
});
