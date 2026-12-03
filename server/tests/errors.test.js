// Error handling (Express 5, errors.js): every id param rejects a malformed id with 400 before
// any handler runs, bad JSON and unknown /api paths get JSON errors, the server survives.
// The caller instructs a real course, so course-level guards (auth, course exists) pass
// and a malformed child id reaches its router.param check.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import { once } from "events";
import { createServer } from "http";
import pino from "pino";
import { createApp } from "../src/app.js";
import { logger } from "../src/lib/logger.js";
import { errorHandler } from "../src/middleware/errors.js";
import { session } from "./setup.js";

const C = "/api/courses/:courseId";
const ROUTES = [
  "GET /api/courses/:id", "PUT /api/courses/:id", "DELETE /api/courses/:id", "PUT /api/courses/status/:id",
  "POST /api/courses/:id/members", "DELETE /api/courses/:id/members/:userId", "POST /api/courses/:id/join",
  `GET ${C}/exercises`, `POST ${C}/exercises`,
  `GET ${C}/exercises/:exerciseId`, `PATCH ${C}/exercises/:exerciseId`, `DELETE ${C}/exercises/:exerciseId`,
  "POST /api/announcements/:courseId", "GET /api/announcements/all/:courseId", "DELETE /api/announcements/all/:courseId",
  "GET /api/announcements/:announcementId", "PATCH /api/announcements/:announcementId",
  "DELETE /api/announcements/:announcementId",
  "GET /api/files/:fileId",
  ...["modules", "assignments"].flatMap((area) => {
    const child = area === "modules" ? ":moduleId" : ":assignmentId";
    return [
      `POST /api/${area}/:courseId`, `GET /api/${area}/:courseId`, `DELETE /api/${area}/:courseId`,
      `GET /api/${area}/:courseId/${child}`, `PATCH /api/${area}/:courseId/${child}`,
      `DELETE /api/${area}/:courseId/${child}`, `PATCH /api/${area}/editFiles/:courseId/${child}`,
      `DELETE /api/${area}/editFiles/:courseId/${child}/:fileId`,
    ];
  }),
  ...["POST", "GET"].map((m) => `${m} /api/assignments/submit/:courseId/:assignmentId`),
  "PATCH /api/assignments/submit/:courseId/:assignmentId/:submissionId",
  "DELETE /api/assignments/submit/:courseId/:assignmentId/:submissionId/:fileId",
  "GET /api/assignments/grades/:courseId/:assignmentId",
  "PATCH /api/assignments/grades/:courseId/:assignmentId/:submissionId/:studentId",
  "DELETE /api/assignments/grades/:courseId/:assignmentId/:submissionId",
  "DELETE /api/assignments/grades/:courseId/:studentId",
  "DELETE /api/assignments/gradesAll/:courseId/:assignmentId",
];
const VALID = "17cb4c27783821d9764a1c2d"; // well-formed, matches no document

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
const agent = request.agent(server);
let courseId;
const call = (method, path) => agent[method.toLowerCase()](path);
const alive = async () => expect((await agent.get("/api/session")).status, "server alive").to.be.below(500);

describe("Express 5 error handling", () => {
  before(async () => {
    const user = { username: "errors_test", email: "errors_test@test.com", password: "pw123456" };
    expect((await agent.post("/api/signup").send(user)).status, "fixture: signup").to.equal(201);
    const course = await agent.post("/api/courses").send({ title: "errors_test", visibility: "Public" });
    expect(course.status, "fixture: course").to.equal(201);
    courseId = course.body._id;
  });
  after(() => server.close());

  describe("malformed id -> 400 Invalid id, one param at a time", () => {
    for (const route of ROUTES) {
      const [method, path] = route.split(" ");
      for (const param of path.match(/:\w+/g)) {
        it(`${route} with ${param}=abc`, async () => {
          const url = path.replace(/:\w+/g, (p) =>
            p === param ? "abc" : p === ":courseId" ? courseId : VALID
          );
          const res = await call(method, url);
          expect([res.status, res.body], res.text.slice(0, 200)).to.deep.equal([400, { message: "Invalid id" }]);
          await alive();
        });
      }
    }
  });

  it("malformed JSON -> JSON 400", async () => {
    const res = await agent.post("/api/signin").set("Content-Type", "application/json").send('{"email":');
    expect([res.status, res.type, res.body.message]).to.deep.equal([400, "application/json", "Malformed JSON"]);
    await alive();
  });

  it("oversized JSON body -> JSON 413", async () => {
    const res = await agent.post("/api/signin").send({ email: "x".repeat(200 * 1024) });
    expect([res.status, res.type]).to.deep.equal([413, "application/json"]);
    await alive();
  });

  it("unknown /api path -> JSON 404", async () => {
    const res = await agent.get("/api/does-not-exist");
    expect([res.status, res.type, res.body.message]).to.deep.equal([404, "application/json", "Not found"]);
  });

  it("a 500 logs the error with method and path only; the error keeps name, message, code and stack", () => {
    const [logged, real] = [[], logger.error];
    logger.error = (...args) => logged.push(args);
    const req = { method: "POST", path: "/api/signin", body: { password: "pw" }, headers: { cookie: "sid" } };
    const err = Object.assign(new Error("boom"), { body: "secret" });
    try {
      errorHandler(err, req, { status: () => ({ json() {} }) });
    } finally {
      logger.error = real;
    }
    expect(logged).to.deep.equal([[{ err, method: "POST", path: "/api/signin" }, "Unhandled error"]]);
    expect(logger[pino.symbols.serializersSym].err(err)).to.have.all.keys("name", "message", "code", "stack");
  });
});
