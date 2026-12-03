import { z, ZodError } from "zod";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { DocumentModel } from "../../../models/documentSchema.js";
import { UserModel } from "../../../models/userSchema.js";
import { getCourseRole } from "../../lib/courseRole.js";
import { logger } from "../../lib/logger.js";
import { limits, storageFullCached } from "../../lib/quotas.js";
import { objectId } from "../../lib/schemas.js";
import { requireSocketAuth } from "../../middleware/auth.js";
import * as docState from "./docState.js";
import * as presence from "./presence.js";

// Largest Socket.IO message accepted. The editor keeps a whole document (images are inline base64)
// under 3 MiB (client/src/utils/documentLimits.ts); this leaves room for packet framing.
export const SOCKET_OPTIONS = { maxHttpBufferSize: 4 * 1024 * 1024 };

const attributes = z.partialRecord(z.enum(docState.ATTRIBUTES), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional();
const count = z.number().int().positive();
// The one embed the editor makes: an image by data: URI (toolbar upload) or http(s) URL (paste).
const embed = z.strictObject({ image: z.string().regex(/^(https?:|data:image\/)/i) });
const deltaOp = z.union([
  z.strictObject({ insert: z.union([z.string(), embed]), attributes }),
  z.strictObject({ retain: count, attributes }),
  z.strictObject({ delete: count }),
]);
// A change to the server copy as it was at `version`.
const change = z.object({ version: z.number().int().nonnegative(), ops: z.array(deltaOp) });
// null clears the cursor (editor blurred); presence.cursors leaves it out
const cursorIndex = z.number().int().nonnegative().nullable();
const jsonBytes = (delta) => Buffer.byteLength(JSON.stringify(delta.ops));
// Refuses a change that takes the document over the size cap, or grows it while storage is nearly full.
function refuse(next, current) {
  const bytes = jsonBytes(next);
  if (bytes > limits.maxDocumentBytes) return "This document is too large to save.";
  if (storageFullCached() && bytes > jsonBytes(current)) return "Storage is almost full. Try again later.";
}
// The attached Servers (one in production; tests attach several in one process), for signout,
// session revocation, membership end and renames.
const servers = new Set();

// Signout: disconnects the sockets of that browser session only; the user's other devices stay.
export const disconnectSession = (sid) => servers.forEach((io) => io.in(`session:${sid}`).disconnectSockets());

// Password change / Google link: drops the user's sockets on every session except `keepSid`.
export const disconnectOtherSessions = (userId, keepSid) =>
  servers.forEach((io) => io.in(`user:${userId}`).except(`session:${keepSid}`).disconnectSockets());

// Takes a socket out of its document: room, presence, admitted id; tells the others.
function leaveDocument(socket) {
  const { docId } = socket.data;
  if (!docId) return;
  socket.leave(docId);
  presence.leave(docId, socket.id);
  socket.data.docId = undefined;
  docState.release(docId).catch((err) => logger.error(err));
  socket.nsp.to(docId).emit("active-users", presence.users(docId));
  socket.nsp.to(docId).emit("receive-cursors", presence.cursors(docId));
}

// Membership ended (removed or left): that user's sockets leave the course's document (its id is
// the course id) but stay connected, since the user is still signed in.
export function closeCourseDocument(courseId, userId) {
  for (const io of servers) {
    const nsp = io.of("/");
    for (const id of [...(nsp.adapter.rooms.get(`user:${userId}`) ?? [])]) {
      const socket = nsp.sockets.get(id);
      if (socket?.data.docId !== String(courseId)) continue;
      leaveDocument(socket);
      socket.emit("document-revoked");
    }
  }
}

// Rename: open documents show the new name at once, without a reconnect.
export function renameUser(userId, username) {
  for (const docId of presence.rename(String(userId), username)) {
    servers.forEach((io) => io.to(docId).emit("active-users", presence.users(docId)));
    servers.forEach((io) => io.to(docId).emit("receive-cursors", presence.cursors(docId)));
  }
}

export function attachSockets(io, session) {
  servers.add(io);
  io.engine.use(session);
  io.use(requireSocketAuth);
  io.on("connection", (socket) => {
    const { _id, username } = socket.request.session.user;
    const user = { userId: String(_id), username };
    socket.join([`session:${socket.request.sessionID}`, `user:${user.userId}`]);

    // A throw answers this socket with document-error; it never reaches the process.
    const safe = (fn) => async (...args) => {
      try {
        await fn(...args);
      } catch (err) {
        if (!(err instanceof ZodError)) logger.error(err);
        socket.emit("document-error", err instanceof ZodError ? "Invalid request" : "Something went wrong");
      }
    };
    // Document events do nothing until get-document has admitted this socket.
    const inDoc = (fn) => safe((...args) => socket.data.docId && fn(socket.data.docId, ...args));
    const leave = () => leaveDocument(socket);

    socket.on("request-user-info", () => socket.emit("user-info", { id: user.userId, username: user.username }));

    // A course's document has the course's id and opens for any member of that course. Anything
    // else, a missing document included, gets the same document-error.
    socket.on("get-document", safe(async (id) => {
      const docId = objectId.parse(id);
      const [course, me] = await Promise.all([
        CourseModel.findById(docId, "instructor tas students"),
        UserModel.findById(user.userId, "username"),
      ]);
      const role = me && getCourseRole(course, user.userId);
      const doc = role && (await DocumentModel.findById(docId, "title"));
      if (!doc) return socket.emit("document-error", "You do not have access to this document");
      // The session's name can be stale after a rename on another device; the database is current.
      user.username = me.username;
      // The live copy, edits not yet written included. Synchronous from here on, so every later
      // change reaches this socket after load-document.
      const state = await docState.acquire(docId);
      if (socket.disconnected) return docState.release(docId);
      leave();
      socket.data.docId = docId;
      socket.join(docId);
      presence.join(docId, socket.id, user);
      socket.emit("load-document", { _id: docId, role, title: doc.title, data: { ops: state.delta.ops }, version: state.version });
      io.to(docId).emit("active-users", presence.users(docId));
    }));

    socket.on("update-cursor", inDoc((docId, index, forDoc) => {
      if (forDoc !== docId) return;
      presence.setCursor(docId, socket.id, cursorIndex.parse(index));
      io.to(docId).emit("receive-cursors", presence.cursors(docId));
    }));

    // Transforms the change against those accepted since its version, applies it and relays it with
    // the new version; the ack carries that version. A change that cannot be applied gets the server
    // copy back instead. No await in here: the event loop keeps changes in order.
    socket.on("send-changes", inDoc((docId, payload, ack) => {
      const { version, ops } = change.parse(payload);
      const op = docState.apply(docId, version, ops, refuse);
      const s = docState.get(docId);
      const copy = { data: { ops: s.delta.ops }, version: s.version };
      // Refused: the sender drops its pending edits and shows the server copy.
      if (typeof op === "string") return socket.emit("document-refused", { message: op, ...copy });
      if (!op) return socket.emit("document-resync", copy);
      socket.broadcast.to(docId).emit("receive-changes", { version: s.version, ops: op.ops });
      if (typeof ack === "function") ack(s.version);
      presence.shiftCursors(docId, socket.id, op.ops);
      io.to(docId).emit("receive-cursors", presence.cursors(docId));
    }));

    // Writes the server copy now (clients never send content); the optional ack fires once stored.
    socket.on("save-document", inDoc(async (docId, ...args) => {
      await docState.flush(docId);
      const ack = args.at(-1);
      if (typeof ack === "function") ack();
    }));

    // Sent to the other sockets only: the sender already shows what it typed. The optional ack
    // fires once the title is handled (stored or rejected), so a client can send its next one.
    socket.on("update-title", inDoc(async (docId, value, ack) => {
      try {
        const title = z.string().max(200).parse(value);
        await DocumentModel.updateOne({ _id: docId }, { title });
        socket.broadcast.to(docId).emit("document-title-updated", title);
      } finally {
        if (typeof ack === "function") ack();
      }
    }));

    socket.on("disconnect", leave);
  });
}
