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
    const Doc = await DocumentModel.findOne({ _id: id });

    return Doc;
  } catch (error) {
    console.error("Error fetching document:", error);
    return null;
  }
}

function setupSocket(io, sessionMiddleware) {
  // Initialize cursor storage
  io.cursorPositions = {};
  io.activeUsers = {}; // Track active users by document ID

  io.use((socket, next) => {
    sessionMiddleware(socket.request, {}, next);
  });

  io.on("connection", (socket) => {
    console.log(`Socket ${socket.id} connected`);

    const user = socket.request.session.user;
    if (!user?._id) {
      socket.disconnect();
      return;
    }
    const userId = user._id.toString();
    const username = user.username; // Assuming 'username' is stored in session

    socket.on("request-user-info", () => {
      socket.emit("user-info", { id: userId, username });
    });

    socket.on("get-document", async (docId) => {
      try {
        if (!io.cursorPositions[docId]) {
          io.cursorPositions[docId] = {};
        }

        socket.on("update-title", async (newTitle) => {
          try {
            const updatedDoc = await DocumentModel.findByIdAndUpdate(
              docId,
              { title: newTitle },
              { new: true }
            );
            if (updatedDoc) {
              // Broadcast to all clients in the document room
              io.to(docId).emit("document-title-updated", updatedDoc.title);
            } else {
              console.log(
                `Document with ID ${docId} not found during title update.`
              );
              // Optionally, you could emit an error back to the client if needed
            }
          } catch (error) {
            console.error("Title update error:", error);
          }
        });

        // Add the user to active users list for the document
        if (!io.activeUsers[docId]) {
          io.activeUsers[docId] = {};
        }
        io.activeUsers[docId][socket.id] = { userId, username };

        // Emit active users list to all clients in the document
        io.to(docId).emit("active-users", Object.values(io.activeUsers[docId]));

        // Cursor position handler
        socket.on("update-cursor", (cursorIndex) => {
          io.cursorPositions[docId][socket.id] = {
            userId,
            username, // Store username with the cursor position
            cursorIndex,
          };

          // Broadcast updated cursor positions to the document
          io.to(docId).emit(
            "receive-cursors",
            Object.values(io.cursorPositions[docId])
          );
        });

        // Cleanup on disconnect
        const cleanup = () => {
          // Remove cursor position
          if (io.cursorPositions[docId]?.[socket.id]) {
            delete io.cursorPositions[docId][socket.id];
            io.to(docId).emit(
              "receive-cursors",
              Object.values(io.cursorPositions[docId])
            );
          }

          // Remove user from active users list
          if (io.activeUsers[docId]?.[socket.id]) {
            delete io.activeUsers[docId][socket.id];
            io.to(docId).emit(
              "active-users",
              Object.values(io.activeUsers[docId]) // Emit updated active users list
            );
          }
        };

        socket.on("disconnect", cleanup);
        socket.on("leave-document", cleanup);

        const document = await getDocument(docId);
        if (!document) {
          socket.emit("document-not-found");
          return socket.disconnect();
        }

        socket.join(docId);
        socket.emit("load-document", {
          _id: document._id,
          data: document.data,
          title: document.title,
        });

        socket.on("send-changes", (delta) => {
          socket.broadcast.to(docId).emit("receive-changes", delta);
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
