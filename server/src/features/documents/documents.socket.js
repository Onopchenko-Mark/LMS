import { z, ZodError } from "zod";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { DocumentModel } from "../../../models/documentSchema.js";
import { getCourseRole } from "../../lib/courseRole.js";
import { logger } from "../../lib/logger.js";
import { objectId } from "../../lib/schemas.js";
import { requireSocketAuth } from "../../middleware/auth.js";
import * as presence from "./presence.js";

const delta = z.object({ ops: z.array(z.looseObject({})) });
const cursorIndex = z.number().int().nonnegative();
let server; // the attached Server, for signout

// Signout: disconnects the sockets of that browser session only; the user's other devices stay.
export const disconnectSession = (sid) => server?.in(`session:${sid}`).disconnectSockets();

export function attachSockets(io, session) {
  server = io;
  io.engine.use(session);
  io.use(requireSocketAuth);
  io.on("connection", (socket) => {
    const { _id, username } = socket.request.session.user;
    const user = { userId: String(_id), username };
    socket.join(`session:${socket.request.sessionID}`);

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
    const leave = () => {
      const { docId } = socket.data;
      if (!docId) return;
      socket.leave(docId);
      presence.leave(docId, socket.id);
      socket.data.docId = undefined;
      io.to(docId).emit("active-users", presence.users(docId));
      io.to(docId).emit("receive-cursors", presence.cursors(docId));
    };

    socket.on("request-user-info", () => socket.emit("user-info", { id: user.userId, username }));

    // A course document opens for any member of its course, a note for its owner while they are a
    // member. Anything else, a missing document included, gets the same document-error.
    socket.on("get-document", safe(async (id) => {
      const docId = objectId.parse(id);
      const doc = await DocumentModel.findById(docId, "course kind owner data title");
      const role = doc && getCourseRole(await CourseModel.findById(doc.course, "instructor tas students"), user.userId);
      if (!role || (doc.kind !== "course" && String(doc.owner) !== user.userId))
        return socket.emit("document-error", "You do not have access to this document");
      leave();
      socket.data.docId = docId;
      socket.join(docId);
      presence.join(docId, socket.id, user);
      const { kind, course, data, title } = doc;
      socket.emit("load-document", { _id: doc._id, kind, course, role, data, title });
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
