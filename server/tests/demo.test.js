// Demo accounts: they cannot change their sign-in details or delete or leave courses, and scripts/demo.js
// seeds and resets their data (run as a child process against a scratch database) without
// touching anything else.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import bcrypt from "bcrypt";
import { execFile } from "child_process";
import { existsSync, unlinkSync, writeFileSync } from "fs";
import { promisify } from "util";
import { UserModel } from "../models/userSchema.js";
import { client, server } from "./setup.js";

const PROFILES = new URL("../images/profiles/", import.meta.url);
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");

describe("demo accounts", () => {
  it("cannot change username, email or password, or delete or leave a course; about and picture are fine", async () => {
    const agent = request.agent(server);
    expect((await agent.post("/api/signup").send({ username: "demo_u", email: "demo_u@test.com", password: "pw123456" })).status).to.equal(201);
    const { body: { user } } = await agent.get("/api/session");
    const courseId = (await agent.post("/api/courses").send({ title: "demo_course", visibility: "Public" })).body._id;
    const other = request.agent(server);
    await other.post("/api/signup").send({ username: "demo_other", email: "demo_other@test.com", password: "pw123456" });
    const joined = (await other.post("/api/courses").send({ title: "demo_joined", visibility: "Public", status: "Published" })).body._id;
    expect((await agent.post(`/api/courses/${joined}/join`)).status).to.equal(200);
    await UserModel.updateOne({ _id: user._id }, { demo: true });

    for (const body of [{ name: "demo_v" }, { email: "demo_v@test.com" }, { password: "pw654321", currentPassword: "pw123456" }]) {
      const res = await agent.patch("/api/users/me").send(body);
      expect([res.status, res.body.message]).to.deep.equal([403, "Demo accounts cannot change their username, email or password."]);
    }
    expect((await agent.patch("/api/users/me").send({ name: "", email: "", password: "", about: "hi" })).status).to.equal(200);
    expect((await agent.patch("/api/users/me").attach("profilePicture", PNG, "p.png")).status).to.equal(200);
    const { profilePicture } = await UserModel.findById(user._id).lean();
    unlinkSync(new URL(profilePicture, PROFILES));
    expect(await UserModel.findById(user._id).lean()).to.include({ username: "demo_u", email: "demo_u@test.com", about: "hi" });

    const res = await agent.delete(`/api/courses/${courseId}`);
    expect([res.status, res.body.message]).to.deep.equal([403, "Demo accounts cannot delete courses."]);
    const left = await agent.post(`/api/courses/${joined}/leave`);
    expect([left.status, left.body.message]).to.deep.equal([403, "Demo accounts cannot leave courses."]);
  });

  describe("scripts/demo.js", () => {
    const uri = new URL(process.env.MONGO_URI_TEST);
    uri.pathname += "_demo";
    const db = client.db(uri.pathname.slice(1));
    const env = { ...process.env, NODE_ENV: "test", MONGO_URI_TEST: uri.href };
    const demo = (command) => promisify(execFile)(process.execPath, ["scripts/demo.js", command], { cwd: new URL("..", import.meta.url), env });
    const COLLECTIONS = ["users", "courses", "modules", "announcements", "assignments", "grades", "quizzes", "quizattempts",
      "exercises", "documents", "files", "fs.files", "sessions"];
    const counts = async () => Object.fromEntries(await Promise.all(COLLECTIONS.map(async (c) => [c, await db.collection(c).countDocuments()])));
    const SEEDED = { users: 9, courses: 3, modules: 10, announcements: 7, assignments: 7, grades: 13, quizzes: 4, quizattempts: 7,
      exercises: 6, documents: 3, files: 9, "fs.files": 9, sessions: 0 };
    const PICTURE = "demo_test_picture.png";

    before(() => db.dropDatabase());
    after(() => db.dropDatabase());

    it("seed, reset, seed: same demo data each time, recreated by reset; other data survives", async () => {
      expect((await demo("seed")).stdout).to.match(/^Demo course created: [0-9a-f]{24}\n$/);
      expect(await counts()).to.deep.equal(SEEDED);
      const { _id: demoCourse, visibility } = await db.collection("courses").findOne({ title: "Intro to Programming (Demo)" });
      expect(visibility, "other users cannot join it").to.equal("Private");
      const explore = await db.collection("courses").find({ visibility: "Public", status: "Published", students: [] }).toArray();
      expect(explore.length, "courses to find in Explore").to.equal(2);
      for (const { _id, title } of explore) {
        const modules = await db.collection("modules").find({ course: _id }).toArray();
        expect(modules.every((m) => m.description && m.files.length && m.activities.length), `${title}: no blank module`).to.equal(true);
        expect(await db.collection("documents").countDocuments({ _id: String(_id) }), `${title}: course document`).to.equal(1);
        for (const c of ["assignments", "quizzes"])
          expect(await db.collection(c).countDocuments({ course: _id, dueDate: { $lte: new Date() } }), `${title}: overdue ${c}`).to.equal(0);
      }
      expect(await db.collection("grades").countDocuments({ feedbackDate: { $gt: new Date() } }), "feedback dated in the future").to.equal(0);
      const student = await db.collection("users").findOne({ email: "student@demo.coursenest.dev" });
      expect(await bcrypt.compare("coursenest-demo", student.hash), "the public password").to.equal(true);

      // Non-demo data, and what a demo user did in and outside the demo course
      const { insertedId: real } = await db.collection("users").insertOne({ username: "real", email: "real@test.com" });
      const { insertedId: realCourse } = await db.collection("courses").insertOne(
        { title: "Real course", instructor: real, students: [real, student._id], tas: [], visibility: "Public" });
      await db.collection("courses").insertOne({ title: "Made by a demo user", instructor: student._id, visibility: "Private" });
      await db.collection("sessions").insertMany([
        { _id: "real_session", session: JSON.stringify({ user: { _id: String(real) } }) },
        { _id: "demo_session", session: JSON.stringify({ user: { _id: String(student._id) } }) },
      ]);
      writeFileSync(new URL(PICTURE, PROFILES), PNG);
      await db.collection("users").updateOne({ _id: student._id }, { $set: { profilePicture: PICTURE } });

      expect((await demo("reset")).stdout).to.match(/^Demo course created: /);
      const kept = { users: 1, courses: 1, sessions: 1 };
      expect(await counts()).to.deep.equal(Object.fromEntries(COLLECTIONS.map((c) => [c, SEEDED[c] + (kept[c] ?? 0)])));
      expect(await db.collection("courses").findOne({ _id: demoCourse }), "the demo course was recreated").to.equal(null);
      expect((await db.collection("courses").findOne({ _id: realCourse })).students).to.deep.equal([real]);
      expect(await db.collection("sessions").distinct("_id")).to.deep.equal(["real_session"]);
      expect(existsSync(new URL(PICTURE, PROFILES)), "the demo user's picture is deleted").to.equal(false);

      expect((await demo("seed")).stdout).to.equal("Demo data already exists\n");
      expect((await counts()).courses).to.equal(4);
    });
  });
});
