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

  // Socket connection setup
  useEffect(() => {
    if (!serverUrl) return;

    const socket = io(serverUrl, {
      withCredentials: true,
      path: "/socket.io",
      transports: ["websocket"],
    });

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

  // Effect for debugging
  // useEffect(() => {
  //   console.log("Current document ID:", docId);
  // }, [docId]);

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
    socketConnection?.emit("update-title", newTitle);
  };

  return (
    <div className="container documentEditor">
      <div className="documentHeader">
        <input
          type="text"
          value={title}
          onChange={handleTitleChange}
          className="docTitle"
          placeholder="Document Title"
        />
      </div>
      <div ref={editorRef} className="editor-container"></div>
    </div>
  );
}
