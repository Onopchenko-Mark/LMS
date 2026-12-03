// Files: GET /api/files/:fileId by File id, readable only by whoever may read its parent module,
// assignment or submission; nosniff on every response, only safe types inline (uploaded HTML is
// never served as a page), CSP sandbox except on PDFs, framed only by the frontend (FileView),
// UTF-8 filenames with a quoted Content-Disposition, module file delete by the DTO id.
import "mocha";
import { expect } from "chai";
import { request } from "chai-http";
import mongoose from "mongoose";
import { once } from "events";
import { createServer } from "http";
import { createApp } from "../src/app.js";
import { session } from "./setup.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";
import { MAX_UPLOAD } from "../src/middleware/upload.js";

const server = createServer(createApp({ session })).listen(0, "127.0.0.1");
await once(server, "listening");
const VALID = "17cb4c27783821d9764a1c2d"; // well-formed, matches no document
const UTF8_NAME = "r\u00e9sum\u00e9 final.pdf";
const FRAME = `frame-ancestors ${process.env.FRONTEND_URL}`;
const SANDBOX = `sandbox; default-src 'none'; ${FRAME}`;
const f = {};
const ok = async (req, status = 200) => {
  const res = await req;
  expect(res.status, res.text).to.equal(status);
  return res.body;
};
const get = (who, url) => (who === "anon" ? request.agent(server) : f[who].agent).get(url).buffer(true);

async function newUser(name) {
  const agent = request.agent(server);
  await ok(agent.post("/api/signup").send({ username: `files_${name}`, email: `files_${name}@test.com`, password: "pw123456" }), 201);
  return { agent, id: (await ok(agent.get("/api/session"))).user._id };
}

describe("files feature", () => {
  before(async () => {
    for (const who of ["instructor", "student", "classmate", "outsider"]) f[who] = await newUser(who);
    const ins = f.instructor.agent;
    f.courseId = (await ok(ins.post("/api/courses").send({ title: "files_course", visibility: "Public", status: "Published" }), 201))._id;
    for (const who of ["student", "classmate"]) await ok(f[who].agent.post(`/api/courses/${f.courseId}/join`));
    const mod = await ok(
      ins
        .post(`/api/modules/${f.courseId}`)
        .field("title", "files_module")
        .attach("files", Buffer.from("hello"), "notes.txt")
        .attach("files", Buffer.from("<script>alert(1)</script>"), { filename: "x.html", contentType: "text/plain" })
        .attach("files", Buffer.from("%PDF-1.4"), UTF8_NAME)
        .attach("files", Buffer.from("let x = 1;"), "app.ts")
        .attach("files", Buffer.from("echo hi"), "run.sh"),
      201
    );
    f.moduleId = mod._id;
    const dtos = (await ok(ins.get(`/api/modules/${f.courseId}/${mod._id}`))).files;
    f.file = Object.fromEntries(dtos.map((d) => [d.filename, d]));
    const asg = await ok(ins.post(`/api/assignments/${f.courseId}`).field("title", "files_asg").field("total", "10"), 201);
    await ok(f.student.agent.post(`/api/assignments/submit/${f.courseId}/${asg._id}`).attach("files", Buffer.from("mine"), "s.txt"), 201);
    f.submission = (await ok(f.student.agent.get(`/api/assignments/submit/${f.courseId}/${asg._id}`))).submissionFiles[0];
  });
  after(() => server.close());

  it("file DTOs carry the File id, the UTF-8 name, the served type and the url", () => {
    expect(f.file["notes.txt"]).to.deep.equal({
      _id: f.file["notes.txt"]._id, filename: "notes.txt", contentType: "text/plain", url: `/api/files/${f.file["notes.txt"]._id}`,
    });
    expect(Object.keys(f.file)).to.have.members(["notes.txt", "x.html", UTF8_NAME, "app.ts", "run.sh"]);
    expect([f.file["x.html"].contentType, f.file["app.ts"].contentType]).to.deep.equal(["text/html", "text/plain"]);
    expect(f.submission.url).to.equal(`/api/files/${f.submission._id}`);
  });

  describe("access (every response has nosniff)", () => {
    for (const [file, table] of [
      ["notes.txt", { anon: 401, outsider: 403, student: 200, instructor: 200 }],
      ["submission", { anon: 401, outsider: 403, classmate: 403, student: 200, instructor: 200 }],
    ])
      for (const [who, status] of Object.entries(table))
        it(`${who} GET ${file} -> ${status}`, async () => {
          const res = await get(who, (f.file[file] ?? f.submission).url);
          expect([res.status, res.headers["x-content-type-options"]]).to.deep.equal([status, "nosniff"]);
        });

    it("a missing File id -> 404, a malformed one -> 400", async () => {
      expect((await get("student", `/api/files/${VALID}`)).status).to.equal(404);
      expect((await get("student", "/api/files/abc")).status).to.equal(400);
    });
  });

  describe("headers", () => {
    const headers = async (name) => {
      const { status, headers: h, body } = await get("student", f.file[name].url);
      expect([status, h["x-frame-options"]]).to.deep.equal([200, undefined]);
      return { type: h["content-type"], disposition: h["content-disposition"].split(";")[0], csp: h["content-security-policy"], body };
    };

    it("an HTML upload is an attachment (whatever type the uploader sent), sandboxed", async () => {
      expect(await headers("x.html")).to.include({ type: "text/html; charset=utf-8", disposition: "attachment", csp: SANDBOX });
    });

    it("text and source files are inline text/plain, sandboxed", async () => {
      for (const name of ["notes.txt", "app.ts", "run.sh"])
        expect(await headers(name)).to.include({ type: "text/plain; charset=utf-8", disposition: "inline", csp: SANDBOX });
    });

    it("a PDF is inline, framed only by the frontend with no sandbox, its UTF-8 name quoted and RFC 5987 encoded", async () => {
      const { headers: h } = await get("student", f.file[UTF8_NAME].url);
      expect([h["content-type"], h["content-security-policy"]]).to.deep.equal(["application/pdf", FRAME]);
      expect(h["content-disposition"]).to.equal(`inline; filename="r_sum_ final.pdf"; filename*=UTF-8''r%C3%A9sum%C3%A9%20final.pdf`);
    });
  });

  describe("module uploads", () => {
    it("an oversize file -> 413 (errors.js)", async () => {
      const big = Buffer.alloc(MAX_UPLOAD + 1);
      const res = await f.instructor.agent.patch(`/api/modules/editFiles/${f.courseId}/${f.moduleId}`).attach("files", big, "big.bin");
      expect([res.status, res.body.message]).to.deep.equal([413, "File too large"]);
    });

    it("re-uploading a name replaces the file; deleting by the DTO id leaves no File doc or blob", async () => {
      const editFiles = `/api/modules/editFiles/${f.courseId}/${f.moduleId}`;
      const old = await FileModel.findById(f.file["notes.txt"]._id);
      await ok(f.instructor.agent.patch(editFiles).attach("files", Buffer.from("v2"), "notes.txt"));
      const [dto] = (await ok(f.instructor.agent.get(`/api/modules/${f.courseId}/${f.moduleId}`))).files.filter((d) => d.filename === "notes.txt");
      expect((await get("student", dto.url)).text).to.equal("v2");
      await ok(f.instructor.agent.delete(`${editFiles}/${dto._id}`));
      const left = await FileModel.find({ filename: "notes.txt" }).lean();
      const blobs = await mongoose.connection.db.collection("fs.files").countDocuments({ filename: "notes.txt" });
      expect({ fileDocs: left.length, blobs, oldDoc: await FileModel.exists({ _id: old._id }) }).to.deep.equal({ fileDocs: 0, blobs: 0, oldDoc: null });
    });
  });
});
