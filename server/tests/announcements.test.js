// Step 7 (announcements feature): members read, the instructor writes (H4), 404 for a missing
// announcement or course, 400 for a missing title or content, content can be cleared (RC7),
// and the course's announcement list stays in sync. Own server: test.js closes the shared one.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import { once } from "events";
import { createServer } from "http";
import { createApp } from "../src/app.js";
import { session } from "./setup.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { AnnouncementModel } from "../models/courseSchemas/announcementSchema.js";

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
      ["student", "POST", "/:courseId", 403], ["student", "PATCH", "/:announcementId", 403], ["ta", "PATCH", "/:announcementId", 403],
      ["student", "DELETE", "/:announcementId", 403], ["outsider", "DELETE", "/all/:courseId", 403],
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
  });
});
