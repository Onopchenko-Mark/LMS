"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import "quill/dist/quill.snow.css";
import type Quill from "quill";
import "./TextEditorStyling.css";

const SAVE_INTERVAL = 1000;
const serverUrl = process.env.NEXT_PUBLIC_SOCKET_URL;

// QUILL Editor Toolbar Options //
const EDITOR_TOOLBAR_OPTIONS = [
  [{ header: [1, 2, 3, 4, 5, 6, false] }],
  [{ font: [] }, { size: ["small", false, "large", "huge"] }],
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

export default function DocumentEditor() {
  const { id: docId } = useParams<{ id: string }>();
  const [socketConnection, setSocketConnection] = useState<Socket | null>(null);
  const [title, setTitle] = useState<string>("");

  const editorRef = useRef<HTMLDivElement | null>(null);
  const quillInstanceRef = useRef<Quill | null>(null);
  const saveIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null); // Track username
  const [userCursors, setUserCursors] = useState<
    Array<{
      userId: string;
      username: string;
      cursorIndex: number;
      color: string;
    }>
  >([]);
  const [activeUsers, setActiveUsers] = useState<
    Array<{ userId: string; username: string }>
  >([]); // Track active users
  const cursorsLayerRef = useRef<HTMLDivElement>(null);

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

    socket.on("connect_error", (err) => {
      console.error("Connection error:", err.message);
    });

    socket.on("document-not-found", () => {
      alert("Document not found!");
      window.location.href = "/";
    });

    socket.on("redirect", (path) => {
      window.location.href = path;
    });

    setSocketConnection(socket);

    return () => {
      socket.disconnect();
      setSocketConnection(null);
    };
  }, [serverUrl]);

  useEffect(() => {
    if (!socketConnection) return;

    socketConnection.on("document-error", (errorMessage) => {
      console.error("Document error:", errorMessage);
      alert(`Document error: ${errorMessage}`);
    });

    return () => {
      socketConnection.off("document-error");
    };
  }, [socketConnection]);

  // Quill initialization and document handling
  useEffect(() => {
    if (!editorRef.current || !socketConnection) return;

    const initializeEditor = async () => {
      const Quill = (await import("quill")).default;
      const quill = new Quill(editorRef.current!, {
        theme: "snow",
        modules: { toolbar: EDITOR_TOOLBAR_OPTIONS },
      });

      quill.disable();
      quill.setText("Loading...");
      quillInstanceRef.current = quill;

      // Real-time text synchronization
      quill.on("text-change", (delta, _, source) => {
        if (source === "user") {
          socketConnection.emit("send-changes", delta);
        }
      });

      socketConnection.on("receive-changes", (delta) => {
        quill.updateContents(delta);
      });

      // Document loading
      socketConnection.once("load-document", (document) => {
        quill.setContents(document.data);
        quill.enable();
        setTitle(document.title);

        // Setup auto-save
        saveIntervalRef.current = setInterval(() => {
          const contents = quill.getContents();
          socketConnection.emit("save-document", contents);
        }, SAVE_INTERVAL);
      });

      // Request document
      socketConnection.emit("get-document", docId);
    };

    initializeEditor();

    return () => {
      if (saveIntervalRef.current) clearInterval(saveIntervalRef.current);
      quillInstanceRef.current = null;
    };
  }, [socketConnection, docId]);

  // Title change handler
  const handleTitleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = event.target.value;
    setTitle(newTitle);
    socketConnection?.emit("update-title", newTitle); // DocId is already in connection context
  };
  // Listen for document title updates
  useEffect(() => {
    if (!socketConnection) return;

    const handleDocumentTitleUpdated = (updatedTitle: string) => {
      setTitle(updatedTitle);
    };

    socketConnection.on("document-title-updated", handleDocumentTitleUpdated);

    return () => {
      socketConnection.off(
        "document-title-updated",
        handleDocumentTitleUpdated
      );
    };
  }, [socketConnection]);

  // Get user ID and username from server
  useEffect(() => {
    if (!socketConnection) return;

    socketConnection.on("user-info", ({ id, username }) => {
      setUserId(id);
      setUsername(username); // Save the username
    });

    return () => {
      socketConnection.off("user-info");
    };
  }, [socketConnection]);

  // Track and send cursor position
  useEffect(() => {
    if (!socketConnection || !quillInstanceRef.current || !userId) return;

    const handler = (range: { index: number }) => {
      if (range) {
        socketConnection.emit("update-cursor", range.index);
      }
    };

    quillInstanceRef.current.on("selection-change", handler);

    return () => {
      quillInstanceRef.current?.off("selection-change", handler);
    };
  }, [socketConnection, userId]);

  // Receive and render cursor positions of other users
  useEffect(() => {
    if (!socketConnection || !userId) return;

    const handler = (
      cursors: Array<{
        userId: string;
        username: string; // Include username
        cursorIndex: number;
        color: string;
      }>
    ) => {
      setUserCursors(cursors.filter((c) => c.userId !== userId));
    };

    socketConnection.on("receive-cursors", handler);
    return () => {
      socketConnection.off("receive-cursors");
    };
  }, [socketConnection, userId]);

  // Render cursor positions on the document
  useEffect(() => {
    if (!quillInstanceRef.current || !cursorsLayerRef.current) return;

    const quill = quillInstanceRef.current;
    const layer = cursorsLayerRef.current;
    while (layer.firstChild) {
      layer.removeChild(layer.firstChild);
    }

    userCursors.forEach(({ username, cursorIndex, color }) => {
      const bounds = quill.getBounds(cursorIndex);
      if (!bounds) return;

      const cursor = document.createElement("div");
      cursor.style.position = "absolute";
      cursor.style.left = `${bounds.left}px`;
      cursor.style.top = `${bounds.top}px`;
      cursor.style.width = "2px";
      cursor.style.height = "20px";
      cursor.style.backgroundColor = color;

      const label = document.createElement("div");
      label.textContent = username;
      label.style.position = "absolute";
      label.style.left = "4px";
      label.style.top = "-20px";
      label.style.color = color;
      label.style.fontSize = "12px";

      cursor.appendChild(label);
      layer.appendChild(cursor);
    });
  }, [userCursors]);

  // Receive and render active user list
  useEffect(() => {
    if (!socketConnection || !userId) return;

    const handler = (users: Array<{ userId: string; username: string }>) => {
      setActiveUsers(users.filter((u) => u.userId !== userId));
    };

    socketConnection.on("active-users", handler);
    return () => {
      socketConnection.off("active-users");
    };
  }, [socketConnection, userId]);

  // Add this useEffect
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

  return (
    <div className="container documentEditor">
      <div className="documentHeader">
        <input
          type="text"
          value={title}
          onChange={handleTitleChange}
          className="docTitle"
        />{" "}
        <div className="activeUsers">
          <h3>Active Editors</h3>
          <ul>
            {activeUsers.map((user) => (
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

      <div className="editor" ref={editorRef}></div>
      <div className="cursors-layer" ref={cursorsLayerRef}></div>
    </div>
  );
}
