// Step 11a (assignments CRUD): members read, the instructor writes, students never see
// submission ids (C6), the weight cap leaves out the edited assignment and answers once (H8),
// weight 0 and empty fields are saved (RC7), and deletes leave no submission, File doc or
// GridFS blob. Own server: test.js closes the shared one.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import mongoose from "mongoose";
import { once } from "events";
import { createServer } from "http";
import { createApp } from "../src/app.js";
import { session } from "./setup.js";
import { AssignmentModel } from "../models/courseSchemas/assignmentSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";
import { GradeModel } from "../models/courseSchemas/gradeSchema.js";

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
// A submission with one file through the (legacy) submit route; its blobs are tracked.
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
      expect([asg.title, asg.total, asg.weight, asg.dueDate]).to.deep.equal(["asg_1", 100, 60, "2027-01-01"]);
      expect(asg.files.map((x) => [x.filename, x.url])).to.deep.equal([["spec.txt", `/api/files/${asg.files[0]._id}`]]);
      expect((await create({ title: " " }, 400)).message).to.equal("Missing assignment title or total mark.");
      expect((await create({ title: "asg_1" }, 409)).message).to.equal("Assignment with title 'asg_1' already exists");
      expect((await create({ title: "asg_x", total: -1 }, 400)).message).to.equal("The total mark must be greater than 0.");
    });

    it("H8: weight overflow plus another error answers once and the server stays up", async () => {
      expect((await create({ weight: 150 }, 400)).message).to.equal("Missing assignment title or total mark.");
      expect((await create({ title: "asg_1", weight: 50 }, 409)).message).to.include("already exists");
      expect((await create({ title: "asg_x", weight: 41 }, 400)).message).to.equal("Total assignment weight cannot exceed 100.");
      expect((await request.agent(server).get("/api/session")).status).to.be.below(500);
      expect(await AssignmentModel.countDocuments({ course: f.courseId })).to.equal(1);
    });

    it("the weight cap leaves out the edited assignment's own weight", async () => {
      f.secondId = (await create({ title: "asg_2", weight: 30 }))._id;
      const ui = { title: "asg_1", description: "new", dueDate: "2027-02-02", total: 100 }; // what CourseAssignment sends
      expect(await patch({ ...ui, weight: 60 })).to.include({ weight: 60, description: "new" });
      expect((await patch({ ...ui, weight: 71 }, 400)).message).to.equal("Total assignment weight cannot exceed 100.");
      expect(await patch({ ...ui, weight: 70 })).to.include({ weight: 70 });
      expect((await patch({ title: "asg_2" }, 409)).message).to.include("already exists");
    });

    it("PATCH saves weight 0 and clears the description and due date; the rest is kept", async () => {
      await patch({ weight: 0, description: "", dueDate: "" });
      expect(await getAssignment()).to.include({ title: "asg_1", total: 100, weight: 0, description: "", dueDate: "" });
      await patch({ title: "" }, 400);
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

    it("deleting an assignment removes its submissions and every file", async () => {
      await ok(call("instructor", "DELETE", `${A}/:courseId/:assignmentId`));
      expect(await leftovers([f.assignmentId])).to.deep.equal({ grades: 0, docs: 0, blobs: 0, chunks: 0 });
      expect((await CourseModel.findById(f.courseId)).assignments.map(String)).to.deep.equal([f.secondId]);
    });

    it("DELETE all leaves nothing; a second one -> 404", async () => {
      await submitTo(f.secondId);
      await ok(call("instructor", "DELETE", `${A}/:courseId`));
      expect(await leftovers([f.secondId])).to.deep.equal({ grades: 0, docs: 0, blobs: 0, chunks: 0 });
      expect((await CourseModel.findById(f.courseId)).assignments).to.have.length(0);
      await ok(call("instructor", "DELETE", `${A}/:courseId`), 404);
    });
  });
});
