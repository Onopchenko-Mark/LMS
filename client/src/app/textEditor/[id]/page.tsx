"use client";

import Link from "next/link";
import toast from "react-hot-toast";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import "quill/dist/quill.snow.css";
import Quill, { Range as QuillRange, Delta } from "quill"; // Import Range as QuillRange and Delta
import "./TextEditorStyling.css";
import { CourseRole } from "@/schema/course.types";
import { documentBackUrl } from "@/utils/courseRole";

const SAVE_INTERVAL = 1000;
const serverUrl = process.env.NEXT_PUBLIC_SOCKET_URL;

// QUILL Editor Toolbar Options //
const EDITOR_TOOLBAR_OPTIONS = [
  [{ header: [1, 2, 3, 4, 5, 6, false] }],
  [{ font: [] }],
  [{ list: "ordered" }, { list: "bullet" }],
  ["bold", "italic", "underline"],
  [{ color: [] }, { background: [] }],
  [{ script: "sub" }, { script: "super" }],
  [{ align: [] }],
  ["link", "image", "blockquote"],
  ["clean"],
];

// Function to generate a color based on the username
function createColorForUser(username: string): string {
  const colorPalette = [
    "#007bff", // (Blue)
    "#28a745", // (Green)
    "#dc3545", // (Red)
    "#ffc107", // (Yellow)
    "#17a2b8", // (Cyan/Teal)
    "#fd7e14", // (Orange)
  ];
  const userHash = username
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colorPalette[userHash % colorPalette.length];
}

function debounce<T extends (...args: unknown[]) => void>(
  fn: T,
  delay: number
) {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), delay);
  };
}

const TextEditorPage = () => {
  const { id: docId } = useParams<{ id: string }>();
  const [socketConnection, setSocketConnection] = useState<Socket | null>(null);
  const [title, setTitle] = useState<string>("");
  // Set when the server refuses the document before it loads (missing, or no access).
  const [blocked, setBlocked] = useState(false);
  const loaded = useRef(false);
  // From load-document: whether this is the course document or a private note, and where it belongs
  const [meta, setMeta] = useState<{ kind: "course" | "note"; course: string; role: CourseRole } | null>(null);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const quillInstanceRef = useRef<Quill | null>(null);
  const saveIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [userCursors, setUserCursors] = useState<
    Array<{
      userId: string;
      username: string;
      cursorIndex: number;
      color: string;
    }>
  >();
  const [activeUsers, setActiveUsers] =
    useState<Array<{ userId: string; username: string }>>(); // Track active users
  const cursorsLayerRef = useRef<HTMLDivElement>(null);
  // Function to trigger cursor re-render
  const forceCursorReRender = useCallback(() => {
    setUserCursors((prevCursors) => [...(prevCursors || [])]); // Create a new array to trigger re-render
  }, []);

  // Debounced resize handler
  const debouncedResizeHandler = useRef(debounce(forceCursorReRender, 200));
  const [currentUserCursorIndex, setCurrentUserCursorIndex] =
    useState<number>(0);
  // Add event listener for window resize
  useEffect(() => {
    const resizeHandler = debouncedResizeHandler.current;

    window.addEventListener("resize", resizeHandler);

    return () => {
      window.removeEventListener("resize", resizeHandler);
    };
  }, [debouncedResizeHandler]);

  const isQuillInitialized = useRef(false);

  // Socket connection setup
  useEffect(() => {
    if (!serverUrl) return;

    const socket = io(serverUrl, {
      withCredentials: true,
      path: "/socket.io",
      transports: ["websocket"],
    });

    // Request user info
    socket.emit("request-user-info");

    // Refused by the server (not signed in) or dropped by it (signed out): no auto-reconnect follows.
    socket.on("connect_error", () => {
      if (!socket.active) window.location.href = "/login";
    });
    socket.on("disconnect", (reason) => {
      if (reason === "io server disconnect") window.location.href = "/login";
    });

    setSocketConnection(socket);
    return () => {
      socket.disconnect();
      setSocketConnection(null);
    };
  }, []);

  // Keep track of errors
  useEffect(() => {
    if (!socketConnection) return;

    socketConnection.on("document-error", (errorMessage) => {
      if (loaded.current) toast.error(errorMessage);
      else setBlocked(true);
    });

    return () => {
      socketConnection.off("document-error");
    };
  }, [socketConnection]);

  // Quill initialization and document handling
  useEffect(() => {
    // Initialize only when socket is connected and Quill is not already initialized
    if (
      !editorRef.current ||
      !socketConnection?.connected ||
      isQuillInitialized.current
    ) {
      return;
    }

    const join = () => socketConnection.emit("get-document", docId);
    const initializeEditor = async () => {
      const Quill = (await import("quill")).default;
      const quill = new Quill(editorRef.current!, {
        theme: "snow",
        modules: { toolbar: EDITOR_TOOLBAR_OPTIONS },
      });

      quill.disable();
      quill.setText("Loading...");
      quillInstanceRef.current = quill;

      isQuillInitialized.current = true; // Mark as initialized
      const emitCursorUpdate = (index: number) => {
        socketConnection.emit("update-cursor", index, docId);
      };

      const selectionHandler = (range: QuillRange | null) => {
        const index = range?.index ?? 0;
        setCurrentUserCursorIndex(index); // Update your own cursor index
        emitCursorUpdate(index); // Still emit for others
      };

      const textHandler = (_delta: Delta, _old: Delta, source: string) => {
        if (source === "user") {
          const range = quillInstanceRef.current?.getSelection();
          if (range) {
            emitCursorUpdate(range.index);
          }
        }
      };

      quill.on("selection-change", selectionHandler);
      quill.on("text-change", textHandler);

      // Saved only after an edit (local or received), so a note's "last edited" time means what it says
      // and a peer still saves edits whose author closed the tab before the next save tick
      let dirty = false;
      quill.on("text-change", (delta, _, source) => {
        if (source === "user") {
          dirty = true;
          socketConnection.emit("send-changes", delta);

          // sync cursor position on text changes
          const range = quill.getSelection();
          if (range) {
            socketConnection.emit("update-cursor", range.index, docId);
          }
        }
      });

      // receive-cursors handler
      socketConnection.on("receive-cursors", (cursors) => {
        const filtered = cursors.filter(
          (c: { userId: string; username: string; cursorIndex: number }) =>
            c.userId !== userId
        );

        setUserCursors(
          filtered.map(
            (c: { userId: string; username: string; cursorIndex: number }) => ({
              ...c,

              color: createColorForUser(c.username),
            })
          )
        );
      });

      socketConnection.on("receive-changes", (delta) => {
        dirty = true;
        quill.updateContents(delta);
      });

      // Document loading
      socketConnection.once("load-document", (document) => {
        loaded.current = true;
        quill.setContents(document.data);
        quill.enable();
        setTitle(document.title);
        setMeta({ kind: document.kind, course: document.course, role: document.role });

        // Send initial cursor position
        const initialRange = quill.getSelection();
        socketConnection.emit("update-cursor", initialRange?.index || 0, docId);

        // Setup auto-save
        saveIntervalRef.current = setInterval(() => {
          if (!dirty) return;
          dirty = false;
          socketConnection.emit("save-document", quill.getContents());
        }, SAVE_INTERVAL);
      });

      // Join now and again after every reconnect: a new server-side socket starts outside the document.
      join();
      socketConnection.on("connect", join);

      quill.root.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          setTimeout(() => {
            const range = quill.getSelection();
            if (range) {
              socketConnection.emit("update-cursor", range.index, docId);
            }
          }, 0);
        }
      });
    };

    initializeEditor();

    return () => {
      socketConnection.off("connect", join);
      if (saveIntervalRef.current) clearInterval(saveIntervalRef.current);
      quillInstanceRef.current = null;
      isQuillInitialized.current = false;
    };
  }, [socketConnection, docId, userId]);

  // Title change handler
  const handleTitleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = event.target.value;
    setTitle(newTitle);
    socketConnection?.emit("update-title", newTitle);
  };
  // Reflect title changes in real time
  useEffect(() => {
    if (!socketConnection) return;

    const handleTitleUpdate = (newTitle: string) => {
      setTitle(newTitle);
    };

    socketConnection.on("document-title-updated", handleTitleUpdate);

    return () => {
      socketConnection.off("document-title-updated", handleTitleUpdate);
    };
  }, [socketConnection]);
  // Get user ID and username from server
  useEffect(() => {
    if (!socketConnection) return;

    socketConnection.on("user-info", ({ id }) => {
      setUserId(id);
    });

    return () => {
      socketConnection.off("user-info");
    };
  }, [socketConnection]);

  // Receive active users list when someone joins
  useEffect(() => {
    if (!socketConnection || !userId) return;

    const handler = (users: Array<{ userId: string; username: string }>) => {
      // Filter out current user and ensure unique entries
      const filtered = users.filter((u) => u.userId !== userId);
      setActiveUsers(filtered);
    };

    socketConnection.on("active-users", handler);

    return () => {
      socketConnection.off("active-users", handler);
    };
  }, [socketConnection, userId]);

  // Update cursor rendering effect
  useEffect(() => {
    if (!quillInstanceRef.current || !cursorsLayerRef.current) return;

    const quill = quillInstanceRef.current;
    const cursorsLayer = cursorsLayerRef.current;

    // Get positions relative to the editor container
    const editorRect = quill.container.getBoundingClientRect();
    const contentRect = quill.root.getBoundingClientRect();

    // Clear previous cursors
    cursorsLayer.innerHTML = "";

    userCursors?.forEach(({ username, cursorIndex, color }) => {
      try {
        const bounds = quill.getBounds(cursorIndex);
        if (!bounds) {
          console.warn("No bounds for cursor index:", cursorIndex);
          return;
        }

        // Calculate final position with scroll offset
        const finalTop = bounds.top + (contentRect.top - editorRect.top) + 25;
        const finalLeft = bounds.left - 1;

        // Create cursor element
        const cursorEl = document.createElement("div");
        cursorEl.className = "cursor-indicator";
        Object.assign(cursorEl.style, {
          position: "absolute",
          backgroundColor: color,
          width: "2px",
          height: `${bounds.height}px`,
          left: `${finalLeft}px`,
          top: `${finalTop}px`,
          transition: "left 0.1s, top 0.1s",
        });

        // Add username label
        const label = document.createElement("div");
        label.textContent = username;
        Object.assign(label.style, {
          position: "absolute",
          top: "-20px",
          left: "2px",
          backgroundColor: color,
          color: "white",
          padding: "2px 5px",
          borderRadius: "3px",
          fontSize: "12px",
          whiteSpace: "nowrap",
        });

        cursorEl.appendChild(label);
        cursorsLayer.appendChild(cursorEl);
      } catch (error) {
        console.error("Error rendering cursor:", error);
      }
    });
  }, [userCursors]);

  // For Resizing issues
  useEffect(() => {
    const handler = debouncedResizeHandler.current; // Store current ref value

    if (handler) {
      window.addEventListener("resize", handler);
      return () => {
        window.removeEventListener("resize", handler);
      };
    }
  }, []); // No dependencies needed since ref doesn't trigger re-renders

  // To render the current users cursor
  useEffect(() => {
    if (
      !quillInstanceRef.current ||
      !cursorsLayerRef.current ||
      userId === null
    ) {
      return;
    }

    const quill = quillInstanceRef.current;
    const cursorsLayer = cursorsLayerRef.current;
    const editorRect = quill.container.getBoundingClientRect();
    const contentRect = quill.root.getBoundingClientRect();

    // Remove any previous current user cursor
    const previousCurrentUserCursor = cursorsLayer.querySelector(
      `.cursor-indicator[data-user-id="${userId}"]`
    );

    if (previousCurrentUserCursor) {
      previousCurrentUserCursor.remove();
    }

    try {
      // Get the current selection range
      const selection = quill.getSelection();
      if (selection) {
        const bounds = quill.getBounds(selection.index);

        if (bounds) {
          const finalTop = bounds.top + (contentRect.top - editorRect.top) + 25;
          const finalLeft = bounds.left - 1;
          const yourColor = "#800080"; // You can choose a specific color
          const cursorEl = document.createElement("div");

          cursorEl.className = "cursor-indicator";
          cursorEl.dataset.userId = userId;

          Object.assign(cursorEl.style, {
            position: "absolute",
            backgroundColor: yourColor,
            width: "2px",
            height: `${bounds.height}px`,
            left: `${finalLeft}px`,
            top: `${finalTop}px`,
            transition: "left 0.1s, top 0.1s",
            zIndex: "10",
          });

          const label = document.createElement("div");
          label.textContent = "You";

          Object.assign(label.style, {
            position: "absolute",
            top: "-20px",
            left: "2px",
            backgroundColor: yourColor,
            color: "white",
            padding: "2px 5px",
            borderRadius: "3px",
            fontSize: "12px",
            whiteSpace: "nowrap",
          });

          cursorEl.appendChild(label);
          cursorsLayer.appendChild(cursorEl);
        }
      }
    } catch (error) {
      console.error("Error rendering your cursor:", error);
    }
  }, [
    currentUserCursorIndex,
    quillInstanceRef,
    cursorsLayerRef,
    userId,
    userCursors,
  ]);

  if (blocked)
    return (
      <div className="w-full h-screen flex flex-col items-center justify-center gap-4 p-page text-center">
        <h3 className="text-lms-purple-500">This document is not available</h3>
        <p className="label">It may have been deleted, or you no longer have access to it.</p>
        <Link href="/dashboard" className="label text-lms-purple-600 hover:underline">
          Go to your dashboard
        </Link>
      </div>
    );

  return (
    <div className="max-w-full container documentEditor">
      <div className="documentHeader">
        {meta && (
          <Link href={documentBackUrl(meta.course, meta.kind, meta.role)} className="label-sm text-lms-purple-600 hover:underline">
            {meta.kind === "note" ? "Back to my notes" : "Back to the course"}
          </Link>
        )}
        <input
          type="text"
          value={title}
          onChange={handleTitleChange}
          className="docTitle"
        />{" "}
        <div className="activeUsers">
          <h3>Active Editors</h3>
          <ul>
            {activeUsers?.map((user) => (
              <li
                key={user.userId}
                style={{ color: createColorForUser(user.username) }}
              >
                {user.username}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="editor">
        <div ref={editorRef}></div>
        <div className="cursors-layer" ref={cursorsLayerRef}></div>
      </div>
    </div>
  );
};

export default TextEditorPage;
