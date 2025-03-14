"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import Quill from "quill";
import "quill/dist/quill.snow.css";
import "./TextEditorStyling.css";

// Time interval (in milliseconds) to save the document
const SAVE_INTERVAL = 1000;
const serverUrl = ""; // NEED TO CONFIGURE BACKEND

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

  // State hooks for managing socket, Quill editor instance, document title, user info, and cursor positions
  const [socketConnection, setSocketConnection] = useState<Socket | null>(null);
  const [editorInstance, setEditorInstance] = useState<Quill | null>(null);
  const [title, setTitle] = useState<string>("");

  // Track user cursor and active users (cursors positions, and active editors)
  const [userIdentifier, setUserIdentifier] = useState<string | null>(null);
  const [currentCursorPos, setCurrentCursorPos] = useState<number | null>(null);
  const [userCursorPositions, setUserCursorPositions] = useState<
    { userId: string; cursorIndex: number }[]
  >([]);
  const [documentEditors, setDocumentEditors] = useState<
    { userId: string; cursorIndex: number }[]
  >([]);

  // Set up the socket connection and request user info from the server
  useEffect(() => {
    if (!serverUrl) return;

    const socket = io(serverUrl, {
      withCredentials: true,
    });

    setSocketConnection(socket);

    // Request user info from the server to assign a user ID
    socket.emit("request-user-info");
    socket.on("user-info", ({ id }: { id: string }) => {
      setUserIdentifier(id);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Periodically save the document to the server at specified intervals
  useEffect(() => {
    if (!socketConnection || !editorInstance) return;

    const saveInterval = setInterval(() => {
      socketConnection.emit("save-document", editorInstance.getContents());
    }, SAVE_INTERVAL);

    return () => {
      clearInterval(saveInterval);
    };
  }, [socketConnection, editorInstance]);

  // Listen for text changes and send updates to the server
  useEffect(() => {
    if (!socketConnection || !editorInstance) return;

    const onTextChange = (
      dataChange: any,
      _oldDataChange: any,
      source: string
    ) => {
      if (source !== "user") return;
      socketConnection.emit("send-changes", dataChange);

      // Track cursor position of the user making the changes
      const selectionRange = editorInstance.getSelection();
      if (selectionRange) {
        setCurrentCursorPos(selectionRange.index);
        socketConnection.emit("update-cursor", docId, selectionRange.index);
      }
    };

    editorInstance.on("text-change", onTextChange);
    return () => {
      editorInstance.off("text-change", onTextChange);
    };
  }, [socketConnection, editorInstance, docId]);

  // Listen for incoming changes from the server and apply them to the editor
  useEffect(() => {
    if (!socketConnection || !editorInstance) return;

    const applyChanges = (dataChange: any) => {
      editorInstance.updateContents(dataChange);
    };
    socketConnection.on("receive-changes", applyChanges);

    return () => {
      socketConnection.off("receive-changes", applyChanges);
    };
  }, [socketConnection, editorInstance]);

  // Load the document content
  useEffect(() => {
    if (!socketConnection || !editorInstance) return;

    socketConnection.once(
      "load-document",
      (document: { data: any; title: string }) => {
        editorInstance.setContents(document.data);
        editorInstance.enable();
        setTitle(document.title);
        socketConnection.emit("update-cursor", docId, 0);
      }
    );

    socketConnection.emit("get-document", docId);
  }, [socketConnection, editorInstance, docId]);

  // Handle title change by the user
  const handleTitleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = event.target.value;
    setTitle(newTitle);
    socketConnection?.emit("update-title", newTitle, docId);
  };

  // Set up the Quill editor and attach it to the wrapper element
  const editorWrapperRef = useCallback((wrapper: HTMLDivElement | null) => {
    if (!wrapper) return;

    wrapper.innerHTML = "";
    const editorElement = document.createElement("div");
    wrapper.append(editorElement);

    const quillEditor = new Quill(editorElement, {
      theme: "snow",
      modules: { toolbar: EDITOR_TOOLBAR_OPTIONS },
    });

    quillEditor.setText("Loading..."); // default for until document is loaded
    setEditorInstance(quillEditor);
  }, []);

  return (
    <div className="container documentEditor">
      <div className="documentHeader">
        <input
          type="text"
          value={title}
          onChange={handleTitleChange}
          className="docTitle"
        />
        <div className="activeUsers">
          <h3>Active Document Editors</h3>
          <ul>
            {documentEditors.map((cursor) => (
              <li
                key={cursor.userId}
                style={{ color: createColorForUser(cursor.userId) }}
              >
                {cursor.userId}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div ref={editorWrapperRef}></div>
    </div>
  );
}
