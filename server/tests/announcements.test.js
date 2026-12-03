// Announcements: members read, staff (instructor and TAs) write, 404 for a missing announcement
// or course, 400 for a missing title or content, content can be cleared (an empty value is saved),
// and the course's announcement list stays in sync. Last, the end-to-end announcement flow from
// the original test.js.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import { once } from "events";
import { createServer } from "http";
import { createApp } from "../src/app.js";
import { session } from "./setup.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { AnnouncementModel } from "../models/courseSchemas/announcementSchema.js";
import { UserModel } from "../models/userSchema.js";

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
const VALID = "17cb4c27783821d9764a1c2d"; // well-formed, matches no document
const A = "/api/announcements";
const f = {};
const fill = (path) => path.replace(/:(\w+)/g, (_, k) => f[k]);
const call = (who, method, path, body = {}) => f[who].agent[method.toLowerCase()](fill(path)).send(body);
const ok = async (req, status = 200) => {
  const res = await req;
  expect(res.status, res.text).to.equal(status);
  return res.body;
};
const courseList = async () => (await CourseModel.findById(f.courseId)).announcements.map(String);

async function newUser(name) {
  const agent = request.agent(server);
  await ok(agent.post("/api/signup").send({ username: `ann_${name}`, email: `ann_${name}@test.com`, password: "pw123456" }), 201);
  return { agent, id: (await ok(agent.get("/api/session"))).user._id };
}

describe("announcements feature", () => {
  before(async () => {
    for (const who of ["instructor", "student", "ta", "outsider"]) f[who] = await newUser(who);
    f.courseId = (await ok(call("instructor", "POST", "/api/courses", { title: "ann_course", visibility: "Public", status: "Published" }), 201))._id;
    await ok(call("student", "POST", "/api/courses/:courseId/join"));
    await CourseModel.updateOne({ _id: f.courseId }, { tas: [f.ta.id] });
    // Unknown keys (postedBy, course) are stripped: the poster and course come from the request.
    await ok(call("instructor", "POST", `${A}/:courseId`, { title: "ann_1", content: "body", postedBy: "x", course: VALID }), 201);
    f.announcementId = (await ok(call("instructor", "GET", `${A}/all/:courseId`)))[0]._id;
  });
  after(() => server.close());

  describe("access", () => {
    for (const [who, method, path, status] of [
      ["student", "GET", "/all/:courseId", 200], ["student", "GET", "/:announcementId", 200], ["ta", "GET", "/:announcementId", 200],
      ["outsider", "GET", "/all/:courseId", 403], ["outsider", "GET", "/:announcementId", 403],
      ["student", "POST", "/:courseId", 403], ["student", "PATCH", "/:announcementId", 403], ["outsider", "PATCH", "/:announcementId", 403],
      ["student", "DELETE", "/:announcementId", 403], ["student", "DELETE", "/all/:courseId", 403], ["outsider", "DELETE", "/all/:courseId", 403],
    ])
      it(`${who} ${method} ${path} -> ${status}`, async () => {
        await ok(call(who, method, A + path, { title: "ann_tampered", content: "x" }), status);
        expect(await AnnouncementModel.countDocuments({ course: f.courseId, title: "ann_1" })).to.equal(1);
      });

    it("GET / groups the caller's announcements by course; no courses is an empty object", async () => {
      const mine = await ok(call("student", "GET", A));
      expect(mine[f.courseId].map((a) => [a.title, a.postedBy])).to.deep.equal([["ann_1", "ann_instructor"]]);
      expect(await ok(call("outsider", "GET", A))).to.deep.equal({});
    });
  });

  describe("status codes", () => {
    for (const [method, path, message] of [
      ["GET", `/${VALID}`, "Announcement not found"], ["PATCH", `/${VALID}`, "Announcement not found"],
      ["DELETE", `/${VALID}`, "Announcement not found"], ["POST", `/${VALID}`, "Course not found"],
    ])
      it(`${method} ${path} -> 404`, async () => {
        expect((await ok(call("instructor", method, A + path, { title: "t", content: "c" }), 404)).message).to.equal(message);
      });

    for (const body of [{ title: "t" }, { content: "c" }, { title: " ", content: "c" }, { title: "t", content: "" }])
      it(`POST ${JSON.stringify(body)} -> 400`, async () => {
        const res = await ok(call("instructor", "POST", `${A}/:courseId`, body), 400);
        expect(res.message).to.equal("Missing title and content for announcement");
      });
  });

  describe("writes", () => {
    it("PATCH changes only the keys sent and can clear the content", async () => {
      const edited = await ok(call("instructor", "PATCH", `${A}/:announcementId`, { content: "" }));
      expect(edited).to.include({ title: "ann_1", content: "" });
      expect((await AnnouncementModel.findById(f.announcementId)).content).to.equal("");
      await ok(call("instructor", "PATCH", `${A}/:announcementId`, { title: "" }), 400);
    });

    it("a TA posts, edits and deletes announcements", async () => {
      await ok(call("ta", "POST", `${A}/:courseId`, { title: "ann_ta", content: "c" }), 201);
      const { _id, postedBy } = (await ok(call("ta", "GET", `${A}/all/:courseId`))).find((a) => a.title === "ann_ta");
      expect(postedBy).to.equal("ann_ta");
      expect(await ok(call("ta", "PATCH", `${A}/${_id}`, { content: "edited" }))).to.include({ content: "edited" });
      await ok(call("ta", "DELETE", `${A}/${_id}`));
      expect([await AnnouncementModel.exists({ _id }), await courseList()]).to.deep.equal([null, [f.announcementId]]);
    });

    it("DELETE removes the announcement and its id from the course", async () => {
      await ok(call("instructor", "DELETE", `${A}/:announcementId`));
      expect(await AnnouncementModel.exists({ _id: f.announcementId })).to.equal(null);
      expect(await courseList()).to.not.include(f.announcementId);
    });

    it("DELETE /all removes every announcement of the course", async () => {
      for (const title of ["ann_2", "ann_3"]) await ok(call("instructor", "POST", `${A}/:courseId`, { title, content: "c" }), 201);
      expect(await courseList()).to.have.length(2);
      await ok(call("instructor", "DELETE", `${A}/all/:courseId`));
      expect([await AnnouncementModel.countDocuments({ course: f.courseId }), await courseList()]).to.deep.equal([0, []]);
    });

    it("a staff session whose user was deleted posts nothing (404)", async () => {
      const gone = await newUser("gone");
      await CourseModel.updateOne({ _id: f.courseId }, { $push: { tas: gone.id } });
      await UserModel.deleteOne({ _id: gone.id });
      const res = await gone.agent.post(`${A}/${f.courseId}`).send({ title: "ann_gone", content: "x" });
      expect([res.status, res.body.message]).to.deep.equal([404, "User not found."]);
      expect(await AnnouncementModel.countDocuments({ title: "ann_gone" })).to.equal(0);
    });
  });

  // Order-dependent, as in the old test.js: user1 posts title1 and title2 to course1.
  describe("legacy announcement flow", () => {
    const list = () => ok(call("user1", "GET", `${A}/all/:course1`));
    const first = async () => `${A}/${(await list())[0]._id}`;
    before(async () => {
      f.user1 = await newUser("user1");
      f.course1 = (await ok(call("user1", "POST", "/api/courses", { title: "ann_course1", visibility: "Public", status: "Published" }), 201))._id;
    });

    for (const n of [1, 2])
      it(`user1 create announcement${n}`, async () => {
        const res = await ok(call("user1", "POST", `${A}/:course1`, { title: `title${n}`, content: `content${n}` }), 201);
        expect(res.message).to.equal("Created announcement");
      });
    it("user1 get all announcements", async () =>
      expect(Object.values(await ok(call("user1", "GET", A)))[0].map((a) => a.title)).to.deep.equal(["title1", "title2"]));
    it("user1 get announcements for course1", async () => expect((await list()).map((a) => a.title)).to.deep.equal(["title1", "title2"]));
    it("user1 get announcement1 by id", async () => expect((await ok(call("user1", "GET", await first()))).title).to.equal("title1"));
    it("user1 edit announcement1", async () => {
      const edited = await ok(call("user1", "PATCH", await first(), { title: "editedtitle1", content: "editedcontent1" }));
      expect(edited.title).to.equal("editedtitle1");
    });
    it("user1 delete announcement1", async () =>
      expect((await ok(call("user1", "DELETE", await first()))).message).to.equal("Announcement deleted successfully"));
    it("user1 delete all announcements for course1", async () =>
      expect((await ok(call("user1", "DELETE", `${A}/all/:course1`))).message).to.equal("All announcements deleted successfully"));
  });
});
