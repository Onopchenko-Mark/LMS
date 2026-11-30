// Step 4 (auth middleware, User select:false): the routes behind the old mis-imported guard
// answer 401 when anonymous, course responses carry no hash or saved code at any depth,
// and the shared middleware chain (requireAuth -> loadCourse -> requireRole -> validate)
// behaves as specified. Step 6 (auth feature): sign-in input, emails, usernames, profile
// pictures, password change and rename. Own servers: test.js closes the shared one.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import express from "express";
import { once } from "events";
import { createServer } from "http";
import { readdirSync, unlinkSync } from "fs";
import { z } from "zod";
import { createApp } from "../src/app.js";
import { errorHandler } from "../src/middleware/errors.js";
import { validate } from "../src/middleware/validate.js";
import { requireAuth, loadCourse, loadCourseVia, requireMember, requireInstructor } from "../src/middleware/auth.js";
import { getCourseRole } from "../src/lib/courseRole.js";
import { AnnouncementModel } from "../models/courseSchemas/announcementSchema.js";
import { UserModel } from "../models/userSchema.js";
import { session } from "./setup.js";

// A probe app that wires the middleware the way feature routers will.
const probe = express().use(session, express.json());
probe.post("/c/:courseId", requireAuth(), loadCourse(), requireMember, validate({ body: z.object({ n: z.coerce.number() }) }),
  (req, res) => res.json({ user: req.user.username, role: req.courseRole, body: req.body }));
probe.get("/a/:announcementId", requireAuth("custom"), loadCourseVia(AnnouncementModel, "announcementId"), requireInstructor,
  (req, res) => res.json({ title: req.doc.title }));
probe.use(errorHandler);

const servers = [createServer(createApp({ session })), createServer(probe)].map((s) => s.listen(0, "127.0.0.1"));
await Promise.all(servers.map((s) => once(s, "listening")));
const [app, probeServer] = servers;
const anon = () => request.execute(app).keepOpen(); // execute() closes the server otherwise
const VALID = "17cb4c27783821d9764a1c2d"; // well-formed, matches no document
const f = {};
const keysDeep = (v) => (v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => [k, ...keysDeep(x)]) : []);

async function newUser(name) {
  const agent = request.agent(app);
  const res = await agent.post("/api/signup").send({ username: `auth_${name}`, email: `auth_${name}@test.com`, password: "pw123456" });
  expect(res.status, "fixture: signup").to.equal(201);
  return { agent, cookie: res.headers["set-cookie"][0].split(";")[0], id: (await agent.get("/api/session")).body.user._id };
}

describe("auth middleware and user secrets", () => {
  before(async () => {
    for (const who of ["instructor", "student", "joiner", "outsider"]) f[who] = await newUser(who);
    const ins = f.instructor.agent;
    f.courseId = (await ins.post("/api/courses").send({ title: "auth_course", visibility: "Public" })).body._id;
    expect((await ins.put(`/api/courses/status/${f.courseId}`).send({ status: "Published" })).status).to.equal(200);
    expect((await f.student.agent.post(`/api/courses/${f.courseId}/join`)).status).to.equal(200);
    expect((await f.student.agent.post("/api/save-code").send({ language: "python", code: "secret()" })).status).to.equal(200);
    expect((await ins.post(`/api/announcements/${f.courseId}`).send({ title: "auth_ann", content: "x" })).status).to.equal(201);
    f.announcementId = (await ins.get(`/api/announcements/all/${f.courseId}`)).body[0]._id;
  });
  after(() => servers.forEach((s) => s.close()));

  describe("formerly open routes -> 401 when anonymous", () => {
    for (const route of [
      "GET /api/announcements/", "GET /api/announcements/all/:courseId", "GET /api/announcements/:announcementId",
      "POST /api/announcements/:courseId", "PATCH /api/announcements/:announcementId",
      "DELETE /api/announcements/:announcementId", "DELETE /api/announcements/all/:courseId",
      "POST /api/documents/:courseId", "DELETE /api/documents/:courseId", "POST /api/save-code", "GET /api/saved-code",
    ]) {
      const [method, path] = route.split(" ");
      it(route, async () => {
        const res = await anon()[method.toLowerCase()](path.replace(/:(\w+)/g, (_, k) => f[k])).send({ title: "t", content: "c" });
        expect([res.status, res.body]).to.deep.equal([401, { message: "Unauthorized: Please sign in." }]);
        expect((await anon().get("/api/session")).status, "server alive").to.be.below(500);
      });
    }
  });

  it("course responses contain no hash or savedCode at any depth", async () => {
    const ins = f.instructor.agent;
    const c = `/api/courses/${f.courseId}`;
    const responses = [
      await anon().get(c), await ins.get(c), await f.student.agent.get(c),
      await ins.put(c).send({ title: "auth_course2" }), await ins.put(`/api/courses/status/${f.courseId}`).send({ status: "Published" }),
      await f.joiner.agent.post(`${c}/join`), await ins.post(`${c}/students`).send({ studentId: f.outsider.id }),
      await ins.delete(`${c}/students`).send({ studentId: f.outsider.id }),
      await anon().get("/api/courses/public"), await f.student.agent.get("/api/courses/enrolled"), await ins.get("/api/courses/managing"),
    ];
    for (const res of responses) {
      expect(res.status, res.req.path).to.equal(200);
      expect(keysDeep(res.body).filter((k) => k === "hash" || k === "savedCode"), res.req.path).to.be.empty;
    }
    expect(keysDeep(responses[0].body), "control: users are populated").to.include("username");
  });

  it("sign-in and saved-code opt back in; toJSON drops hash even when selected", async () => {
    const signin = await anon().post("/api/signin").send({ email: "auth_student@test.com", password: "pw123456" });
    expect(signin.status).to.equal(200);
    expect((await f.student.agent.get("/api/saved-code")).body.savedCode).to.equal("secret()");
    const user = await UserModel.findById(f.student.id).select("+hash");
    expect(user.hash, "control: +hash loads it").to.match(/^\$2b\$/);
    expect(user.toJSON()).to.not.have.any.keys("hash", "__v");
  });

  describe("middleware chain (probe app)", () => {
    const call = (who, path) => {
      const req = request.execute(probeServer).keepOpen()[path.startsWith("/a/") ? "get" : "post"](path);
      return who ? req.set("Cookie", f[who].cookie) : req;
    };
    const cases = [
      [null, "/c/:courseId", 401, { message: "Unauthorized: Please sign in." }],
      ["outsider", "/c/:courseId", 403],
      ["student", `/c/${VALID}`, 404, { message: "Course not found" }],
      ["student", "/c/:courseId", 200, { user: "auth_student", role: "student", body: { n: 2 } }, { n: "2", extra: 1 }],
      ["instructor", "/c/:courseId", 400, undefined, { n: "x" }],
      [null, "/a/:announcementId", 401, { message: "custom" }],
      ["student", "/a/:announcementId", 403],
      ["instructor", `/a/${VALID}`, 404, { message: "Announcement not found" }],
      ["instructor", "/a/:announcementId", 200, { title: "auth_ann" }],
    ];
    for (const [who, path, status, body, send = {}] of cases)
      it(`${who ?? "anon"} ${path} -> ${status}`, async () => {
        const res = await call(who, path.replace(/:(\w+)/g, (_, k) => f[k])).send(send);
        expect(res.status, res.text).to.equal(status);
        if (body) expect(res.body).to.deep.equal(body);
      });

    it("getCourseRole handles populated refs and missing input", () => {
      const course = { instructor: { _id: "a" }, tas: [{ _id: "b" }], students: ["c"] };
      expect(["a", "b", "c", "d"].map((id) => getCourseRole(course, id))).to.deep.equal(["instructor", "ta", "student", null]);
      expect([getCourseRole(null, "a"), getCourseRole(course, undefined)]).to.deep.equal([null, null]);
    });
  });

  describe("auth feature", () => {
    const PROFILES = new URL("../images/profiles/", import.meta.url);
    const pictures = () => readdirSync(PROFILES);
    const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex"); // a PNG signature and IHDR
    const status = async (req) => (await req).status;

    it("sign-in with a non-string email or password is a 400 and creates no session (RC6)", async () => {
      for (const body of [{ email: { $ne: null }, password: "pw123456" }, { email: "auth_student@test.com", password: 123 }]) {
        const agent = request.agent(app);
        const res = await agent.post("/api/signin").send(body);
        expect([res.status, res.body.message]).to.deep.equal([400, "Invalid credentials"]);
        expect(await status(agent.get("/api/session"))).to.equal(401);
      }
    });

    it("emails are trimmed, lowercased and unique; usernames are unique at signup too", async () => {
      const taken = { message: "User with that email/username already exists" };
      const signup = (username, email) => anon().post("/api/signup").send({ username, email, password: "pw123456" });
      expect((await signup("auth_case", " AUTH_Student@Test.com ")).body).to.deep.equal(taken);
      expect((await signup("auth_student", "auth_other@test.com")).body).to.deep.equal(taken);
      const res = await anon().post("/api/signin").send({ email: " Auth_Student@TEST.com", password: "pw123456" });
      expect([res.status, res.body.email]).to.deep.equal([200, "auth_student@test.com"]);
      expect(await status(signup("auth_mixed", "Auth_Mixed@Test.com"))).to.equal(201);
    });

    it("profile update with your own username and email is not a conflict", async () => {
      const me = f.outsider.agent;
      const res = await me.patch("/api/users/me").send({ name: "auth_outsider", email: "AUTH_outsider@test.com", about: "mine" });
      expect(res.status, res.text).to.equal(200);
      expect((await me.get("/api/session")).body.user).to.include({ email: "auth_outsider@test.com", about: "mine" });
      expect(await status(me.patch("/api/users/me").send({ name: "auth_student" }))).to.equal(409);
    });

    it("anonymous PATCH /users/me is a 401 and writes no file", async () => {
      const before = pictures();
      const res = await anon().patch("/api/users/me").attach("profilePicture", PNG, "a.png");
      expect([res.status, res.body]).to.deep.equal([401, { message: "Unauthorized: Please sign in." }]);
      expect(pictures()).to.deep.equal(before);
    });

    it("a profile picture must be an image of at most 2 MB; a replaced picture is deleted", async () => {
      const me = f.joiner.agent;
      const before = pictures();
      const upload = (bytes, name = "p.png") => me.patch("/api/users/me").attach("profilePicture", bytes, name);
      expect(await status(upload(Buffer.from("<svg><script>alert(1)</script></svg>")))).to.equal(400);
      expect(await status(upload(Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024)])))).to.equal(413);
      expect(pictures(), "rejected uploads leave no file").to.deep.equal(before);
      for (let i = 0; i < 2; i++) expect(await status(upload(PNG))).to.equal(200);
      const added = pictures().filter((p) => !before.includes(p));
      added.forEach((p) => unlinkSync(new URL(p, PROFILES)));
      expect(added, "the second upload replaced the first").to.have.length(1);
    });

    it("a password change needs the current password and signs out the user's other sessions", async () => {
      const { agent } = await newUser("pwchange");
      const other = request.agent(app);
      expect(await status(other.post("/api/signin").send({ email: "auth_pwchange@test.com", password: "pw123456" }))).to.equal(200);
      for (const currentPassword of [undefined, "wrong"])
        expect(await status(agent.patch("/api/users/me").send({ password: "newpass99", currentPassword }))).to.equal(403);
      expect(await status(other.get("/api/session")), "control: other session alive").to.equal(200);
      expect(await status(agent.patch("/api/users/me").send({ password: "newpass99", currentPassword: "pw123456" }))).to.equal(200);
      expect(await status(agent.get("/api/session")), "own session kept").to.equal(200);
      expect(await status(other.get("/api/session")), "other session ended").to.equal(401);
      expect(await status(f.student.agent.get("/api/session")), "other users untouched").to.equal(200);
      expect(await status(anon().post("/api/signin").send({ email: "auth_pwchange@test.com", password: "newpass99" }))).to.equal(200);
    });

    it("a rename shows up in new announcements", async () => {
      const ins = f.instructor.agent;
      expect(await status(ins.patch("/api/users/me").send({ name: "auth_renamed" }))).to.equal(200);
      expect(await status(ins.post(`/api/announcements/${f.courseId}`).send({ title: "auth_renamed_ann", content: "x" }))).to.equal(201);
      const list = (await ins.get(`/api/announcements/all/${f.courseId}`)).body;
      expect(list.find((a) => a.title === "auth_renamed_ann").postedBy).to.equal("auth_renamed");
    });

    it("save-code needs a language and a code string", async () => {
      const res = await f.student.agent.post("/api/save-code").send({ code: { $ne: null } });
      expect([res.status, res.body.message]).to.deep.equal([400, "Language and code are required."]);
    });
  });
});
