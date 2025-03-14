import { DocumentModel } from "../models/documentSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js"; // Import Course model

const SAVE_INTERVAL = 1000;

// Debounce utility
function debounce(func, wait) {
  let timeout;
  return function (...args) {
    const context = this;
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(context, args), wait);
  };
}

async function getDocument(id) {
  try {
    console.log(`Fetching document with ID: ${id}`);
    if (!id) return null;
    console.log(id);
    const Doc = await DocumentModel.findOne({ _id: id });
    console.log(Doc);

    return Doc;
    // console.log(`Document found: ${!!doc}`);
    // return doc;
  } catch (error) {
    console.error("Error fetching document:", error);
    return null;
  }
}

function setupSocket(io, sessionMiddleware) {
  io.use((socket, next) => {
    sessionMiddleware(socket.request, {}, next);
  });

  io.on("connection", (socket) => {
    console.log(`Socket ${socket.id} connected`);

    const user = socket.request.session.user;
    if (!user?._id) {
      console.log("User not authenticated, disconnecting");
      socket.disconnect();
      return;
    }
    const userId = user._id.toString();
    console.log(`User connected: ${userId}`);

    socket.on("get-document", async (docId) => {
      try {
        console.log(`Document requested: ${docId}`);

        if (!docId.match(/^[0-9a-fA-F]{24}$/)) {
          console.log(`Invalid ID format: ${docId}`);
          socket.emit("document-not-found");
          return socket.disconnect();
        }

        const document = await getDocument(docId);
        if (!document) {
          console.log(`Document ${docId} not found in DB`);
          socket.emit("document-not-found");
          return socket.disconnect();
        }

        console.log(
          `Document owner: ${document.owner}, Shared users: ${document.sharedUsers}`
        );
        const isOwner = document.owner.toString() === userId;

        const course = await CourseModel.findById(docId);
        let isInstructor = false;
        let isStudent = false;

        if (course) {
          isInstructor = course.instructor?._id.toString() === userId;
          isStudent = course.students?.some(
            (student) => student._id.toString() === userId
          );
          console.log(
            `Course found. Instructor: ${
              course.instructor?._id
            }, Students: ${course.students?.map((s) => s._id).join(", ")}`
          );
          console.log(
            `Is Instructor: ${isInstructor}, Is Student: ${isStudent}`
          );
        } else {
          console.log(`Course with ID ${docId} not found.`);
        }

        if (!isOwner && !isInstructor && !isStudent) {
          console.log(
            `User ${userId} not authorized for document/course ${docId}`
          );
          socket.emit("redirect", "/currentCourses");
          return socket.disconnect();
        }

        console.log(`Granting access to doc ${docId}`);
        socket.join(docId);
        socket.emit("load-document", {
          _id: document._id,
          data: document.data,
          title: document.title,
        });

        socket.on("send-changes", (delta) => {
          socket.broadcast.to(docId).emit("receive-changes", delta);
        });

        const saveDocument = debounce(async (data) => {
          try {
            await DocumentModel.findByIdAndUpdate(docId, { data });
          } catch (error) {
            console.error("Save error:", error);
          }
        }, SAVE_INTERVAL);

        socket.on("save-document", saveDocument);

        socket.on("update-title", async (newTitle) => {
          try {
            const updatedDoc = await DocumentModel.findByIdAndUpdate(
              docId,
              { title: newTitle },
              { new: true }
            );
            io.to(docId).emit("document-title-updated", updatedDoc.title);
          } catch (error) {
            console.error("Title update error:", error);
          }
        });
      } catch (error) {
        console.error("Document error:", error);
        socket.emit("document-error", error.message);
        socket.disconnect();
      }
    });

    socket.on("disconnect", () => {
      console.log(`Socket ${socket.id} disconnected`);
    });
  });
}

export default setupSocket;
