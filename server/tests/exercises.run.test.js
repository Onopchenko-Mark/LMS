// Phase 4 step 5 (code runner): POST .../exercises/:exerciseId/run sends the program to Piston
// (a local stub here) with the hidden tests added server-side, maps its answer to a small
// result, answers 503 when Piston is missing or failing and 429 past 10 runs a minute.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import { once } from "events";
import { createServer } from "http";
import { server } from "./setup.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { ExerciseModel } from "../models/courseSchemas/exerciseSchema.js";

const users = {};
let path, sent, reply;
const piston = createServer(async (req, res) => {
  let data = "";
  for await (const chunk of req) data += chunk;
  sent = { url: req.url, ...JSON.parse(data) };
  const [status, body] = reply();
  res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}).listen(0, "127.0.0.1");
await once(piston, "listening");
const PISTON_URL = `http://127.0.0.1:${piston.address().port}`;
const answer = (body, status = 200) => (reply = () => [status, body]);
const run = async (who, body, status = 200) => {
  sent = undefined;
  const res = await (who ? users[who].post(path) : request.agent(server).post(path)).send(body);
  expect(res.status, res.text).to.equal(status);
  return res.body;
};

describe("exercise runs", () => {
  before(async () => {
    for (const who of ["instructor", "ta", "student", "outsider", "spammer"]) {
      users[who] = request.agent(server);
      await users[who].post("/api/signup").send({ username: `run_${who}`, email: `run_${who}@test.com`, password: "pw123456" });
    }
    const course = (await users.instructor.post("/api/courses").send({ title: "run_course", visibility: "Public", status: "Published" })).body;
    for (const who of ["student", "spammer"]) expect((await users[who].post(`/api/courses/${course._id}/join`)).status).to.equal(200);
    const ta = (await users.ta.get("/api/session")).body.user._id;
    await CourseModel.updateOne({ _id: course._id }, { tas: [ta] });
    const exercise = await ExerciseModel.create({ title: "run_ex", course: course._id, language: "python", starterCode: "# starter", testingCode: "# tests" });
    path = `/api/courses/${course._id}/exercises/${exercise._id}/run`;
    process.env.PISTON_URL = PISTON_URL;
  });
  beforeEach(() => answer({ run: { output: "ok\n", code: 0, signal: null } }));
  after(() => {
    delete process.env.PISTON_URL;
    piston.close();
  });

  it("anonymous -> 401, non-member -> 403, and Piston is not called", async () => {
    await run(null, { code: "x" }, 401);
    await run("outsider", { code: "x" }, 403);
    expect(sent).to.equal(undefined);
  });

  it("a student's code runs with the hidden tests appended", async () => {
    expect(await run("student", { code: "print(1)" })).to.deep.equal({ stage: "run", ok: true, output: "ok\n", exitCode: 0, signal: null });
    expect(sent).to.deep.include({ url: "/api/v2/execute", language: "python", version: "3.12.0", run_timeout: 3000, compile_timeout: 10000 });
    expect(sent.files).to.deep.equal([{ content: "print(1)\n\n# tests" }]);
  });

  it("a student cannot run the testing code; staff run it after the stored starter code", async () => {
    expect((await run("student", { code: "x", file: "testingCode" }, 403)).message).to.equal("Only staff can run the testing code");
    expect(sent).to.equal(undefined);
    await run("ta", { code: "# new tests", file: "testingCode" });
    expect(sent.files).to.deep.equal([{ content: "# starter\n\n# new tests" }]);
  });

  it("rejects empty or oversized code and unknown files", async () => {
    for (const body of [{}, { code: "" }, { code: "x".repeat(64 * 1024 + 1) }, { code: "x", file: "description" }])
      await run("instructor", body, 400);
    expect(sent).to.equal(undefined);
  });

  it("maps compile errors, runtime errors and limits; long output is truncated", async () => {
    const fail = (code, output, signal = null) => ({ code, output, signal });
    const cases = [
      [{ compile: fail(1, "error: ';' expected"), run: undefined }, { stage: "compile", ok: false, output: "error: ';' expected", exitCode: 1 }],
      [{ compile: fail(0, ""), run: fail(1, "Traceback") }, { stage: "run", ok: false, output: "Traceback", exitCode: 1 }],
      [{ run: { ...fail(null, "", "SIGKILL"), message: "Time limit exceeded" } }, { ok: false, output: "Time limit exceeded", signal: "SIGKILL" }],
    ];
    for (const [body, expected] of cases) {
      answer(body);
      expect(await run("instructor", { code: "x" })).to.deep.include(expected);
    }
    answer({ run: fail(0, "x".repeat(20000)) });
    expect((await run("instructor", { code: "x" })).output).to.equal(`${"x".repeat(16 * 1024)}\n[output truncated]`);
  });

  it("503 when Piston errors, is down or is not configured, without leaking its URL", async () => {
    answer({ message: "python-3.12.0 runtime is unknown" }, 400);
    const failed = await run("ta", { code: "x" }, 503);
    process.env.PISTON_URL = "http://127.0.0.1:1";
    const down = await run("ta", { code: "x" }, 503);
    delete process.env.PISTON_URL;
    const unset = await run("ta", { code: "x" }, 503);
    process.env.PISTON_URL = PISTON_URL;
    expect([failed, down, unset].map((b) => JSON.stringify(b))).to.deep.equal([
      '{"message":"Code runner unavailable"}',
      '{"message":"Code runner unavailable"}',
      '{"message":"Code runner is not configured"}',
    ]);
  });

  it("allows 10 runs a minute per user", async () => {
    for (let i = 0; i < 10; i++) await run("spammer", { code: "x" });
    expect((await run("spammer", { code: "x" }, 429)).message).to.equal("Too many runs, try again in a minute");
    await run("student", { code: "x" });
  });
});
