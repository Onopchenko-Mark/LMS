import { DocumentModel } from "../models/documentSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js"; // Import Course model

const SAVE_INTERVAL = 100;

// Utility function to debounce a given function
function debounce(func, wait) {
  let timeout;
  return function (...args) {
    const context = this;
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(context, args), wait);
  };
}

// Asynchronously retrieves a document from the database by its ID
async function getDocument(id) {
  try {
    console.log(`Workspaceing document with ID: ${id}`);
    if (!id) return null;
    const Doc = await DocumentModel.findOne({ _id: id });

    return Doc;
  } catch (error) {
    console.error("Error fetching document:", error);
    return null;
  }
}

// Sets up the Socket.IO listeners and handlers
function setupSocket(io, sessionMiddleware) {
  // Initialize cursor storage
  io.cursorPositions = {};
  io.activeUsers = {}; // Track active users by document ID

  // Middleware to use the session for authentication
  io.use((socket, next) => {
    sessionMiddleware(socket.request, {}, next);
  });

  // Event handler for when a new socket connection is established
  io.on("connection", (socket) => {
    console.log(`Socket ${socket.id} connected`);

    // Get user information from the session, disconnect if not authenticated
    const user = socket.request.session.user;
    if (!user?._id) {
      socket.disconnect();
      return;
    }
    const userId = user._id.toString();
    const username = user.username;

    socket.on("request-user-info", () => {
      socket.emit("user-info", { id: userId, username });
    });

    // Event handler for when a client requests to join a specific document
    socket.on("get-document", async (docId) => {
      try {
        // Update the cursor handler to expect parameters correctly
        socket.on("update-cursor", (cursorIndex, receivedDocId) => {
          if (typeof cursorIndex !== "number" || cursorIndex < 0) {
            console.log("Invalid cursor index:", cursorIndex);
            return;
          }

          if (receivedDocId !== docId) {
            console.log(
              `DOC ID MISMATCH - Expected ${docId}, Got ${receivedDocId}`
            );
            return;
          }

          if (!io.cursorPositions[docId]) {
            io.cursorPositions[docId] = {};
          }

          io.cursorPositions[docId][socket.id] = {
            userId: userId,
            username: username,
            cursorIndex: cursorIndex, // Now gets the actual number
          };

          console.log("TESTTT", io.cursorPositions[docId]);
          io.to(docId).emit(
            "receive-cursors",
            Object.values(io.cursorPositions[docId])
          );
        });
        if (!io.cursorPositions[docId]) {
          io.cursorPositions[docId] = {};
        }

        // Debounced function to save the document content to the database
        const saveDocument = debounce(async (data) => {
          try {
            await DocumentModel.findByIdAndUpdate(docId, { data });
          } catch (error) {
            console.error("Save error:", error);
          }
        }, SAVE_INTERVAL);

        // Add this event listener for save-document
        socket.on("save-document", saveDocument);

        // Event handler for updating the document's title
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
            }
          } catch (error) {
            console.error("Title update error:", error);
          }
        });

        // Join the room first
        socket.join(docId);

        // Initialize active users structure
        if (!io.activeUsers[docId]) io.activeUsers[docId] = new Map();

        // Add user to active users (using Map for better management)
        io.activeUsers[docId].set(socket.id, {
          userId: userId,
          username: username,
        });

        // Add the user to active users list for the document
        if (!io.activeUsers[docId]) {
          io.activeUsers[docId] = {};
        }
        io.activeUsers[docId][socket.id] = { userId, username };

        // Emit active users list to all clients in the document
        io.to(docId).emit("active-users", Object.values(io.activeUsers[docId]));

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

          // Adjust other users' cursors
          if (io.cursorPositions[docId]) {
            const changeIndex = delta.ops.reduce((sum, op) => {
              if (op.retain) return sum + op.retain;
              if (op.insert && typeof op.insert === "string") return sum;
              if (op.delete) return sum;
              return sum;
            }, 0);

            const lengthChange = delta.ops.reduce((sum, op) => {
              if (op.insert && typeof op.insert === "string")
                return sum + op.insert.length;
              if (op.delete) return sum - op.delete;
              return sum;
            }, 0);

            for (const socketId in io.cursorPositions[docId]) {
              if (socketId !== socket.id) {
                const cursorInfo = io.cursorPositions[docId][socketId];
                if (cursorInfo.cursorIndex > changeIndex) {
                  io.cursorPositions[docId][socketId].cursorIndex +=
                    lengthChange;
                }
              }
            }
            // Broadcast updated cursors
            io.to(docId).emit(
              "receive-cursors",
              Object.values(io.cursorPositions[docId])
            );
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
