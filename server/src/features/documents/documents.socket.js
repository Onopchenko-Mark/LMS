import { z, ZodError } from "zod";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { DocumentModel } from "../../../models/documentSchema.js";
import { UserModel } from "../../../models/userSchema.js";
import { getCourseRole } from "../../lib/courseRole.js";
import { logger } from "../../lib/logger.js";
import { objectId } from "../../lib/schemas.js";
import { requireSocketAuth } from "../../middleware/auth.js";
import * as presence from "./presence.js";

const delta = z.object({ ops: z.array(z.looseObject({})) });
const cursorIndex = z.number().int().nonnegative();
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
      const doc = role && (await DocumentModel.findById(docId, "data title"));
      if (!doc) return socket.emit("document-error", "You do not have access to this document");
      // The session's name can be stale after a rename on another device; the database is current.
      user.username = me.username;
      leave();
      socket.data.docId = docId;
      socket.join(docId);
      presence.join(docId, socket.id, user);
      socket.emit("load-document", { _id: docId, role, data: doc.data, title: doc.title });
      io.to(docId).emit("active-users", presence.users(docId));
    }));

    socket.on("update-cursor", inDoc((docId, index, forDoc) => {
      if (forDoc !== docId) return;
      presence.setCursor(docId, socket.id, cursorIndex.parse(index));
      io.to(docId).emit("receive-cursors", presence.cursors(docId));
    }));

    socket.on("send-changes", inDoc((docId, changes) => {
      const { ops } = delta.parse(changes);
      socket.broadcast.to(docId).emit("receive-changes", { ops });
      presence.shiftCursors(docId, socket.id, ops);
      io.to(docId).emit("receive-cursors", presence.cursors(docId));
    }));

    // The optional ack fires once the save is stored, so a client can tell when it landed.
    socket.on("save-document", inDoc(async (docId, data, ack) => {
      await DocumentModel.updateOne({ _id: docId }, { data: delta.parse(data) });
      if (typeof ack === "function") ack();
    }));

    socket.on("update-title", inDoc(async (docId, value) => {
      const title = z.string().max(200).parse(value);
      await DocumentModel.updateOne({ _id: docId }, { title });
      io.to(docId).emit("document-title-updated", title);
    }));

    socket.on("disconnect", leave);
  });
}
