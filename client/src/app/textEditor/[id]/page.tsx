"use client";

import Link from "next/link";
import toast from "react-hot-toast";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import "quill/dist/quill.snow.css";
import Quill, { Range as QuillRange } from "quill";
import Delta from "quill-delta";
import "./TextEditorStyling.css";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import { CourseRole } from "@/schema/course.types";
import { documentBackUrl } from "@/utils/courseRole";
import { deltaBytes, imageRejection, MAX_DOCUMENT_BYTES, TOO_LARGE_FOR_IMAGE } from "@/utils/documentLimits";
import { EDITOR_FORMATS } from "@/utils/editorFormats";
import { OtClient } from "@/utils/otClient";
import cursorPosition from "@/utils/editorCursor";
import { createTitleSender } from "@/utils/titleSender";
import userColor from "@/utils/userColor";

// Longest wait, when leaving, for edits the server has not acknowledged yet before disconnecting.
const LEAVE_TIMEOUT = 2000;
// A title send not acknowledged by then (e.g. the socket is not in the document) frees the next one.
const TITLE_ACK_TIMEOUT = 5000;
// Matches the server's limit on update-title (documents.socket.js).
const TITLE_MAX = 200;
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
  // From load-document: the caller's role in the course, which decides where the back link goes
  const [role, setRole] = useState<CourseRole>();
  // "connecting" until the first connect; "retrying" while socket.io-client retries after a failed
  // or dropped connection; "online" while connected.
  const [connection, setConnection] = useState<"connecting" | "online" | "retrying">("connecting");
  // True while this connection is admitted to the document (from load-document to a disconnect).
  const [editable, setEditable] = useState(false);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const quillInstanceRef = useRef<Quill | null>(null);
  const otRef = useRef<OtClient | null>(null);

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
    useState<number | null>(null);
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

    // Asked on every connect: a request sent while a first connection dropped would be lost.
    socket.on("connect", () => {
      setConnection("online");
      socket.emit("request-user-info");
    });

    // Refused by the server (not signed in) or dropped by it (signed out): no auto-reconnect follows.
    // Otherwise (server unreachable, network lost) the client keeps retrying: say so.
    socket.on("connect_error", () => {
      if (!socket.active) window.location.href = "/login";
      else setConnection("retrying");
    });
    socket.on("disconnect", (reason) => {
      if (reason === "io server disconnect") window.location.href = "/login";
      else if (socket.active) setConnection("retrying");
    });

    setSocketConnection(socket);
    return () => {
      setSocketConnection(null);
      // Edits the server has not acknowledged yet get LEAVE_TIMEOUT to land before the disconnect.
      const ot = otRef.current;
      if (!ot?.inflight || !socket.connected) return void socket.disconnect();
      const timer = setTimeout(() => socket.disconnect(), LEAVE_TIMEOUT);
      ot.idle = () => {
        clearTimeout(timer);
        socket.disconnect();
      };
      // The editor's listeners go with it; keep transforming the pending edits past remote ones.
      socket.on("receive-changes", ({ version, ops }) => ot.remote(version, new Delta(ops)));
    };
  }, []);

  // Keep track of errors
  useEffect(() => {
    if (!socketConnection) return;

    socketConnection.on("document-error", (errorMessage) => {
      if (loaded.current) toast.error(errorMessage);
      else setBlocked(true);
    });
    // Removed from the course or left it: the server no longer relays or saves this document.
    socketConnection.on("document-revoked", () => setBlocked(true));

    return () => {
      socketConnection.off("document-error");
      socketConnection.off("document-revoked");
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

    // Socket listeners this effect adds, removed again on cleanup.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const listeners: Array<[string, (...args: any[]) => void]> = [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const listen = (event: string, fn: (...args: any[]) => void) => {
      socketConnection.on(event, fn);
      listeners.push([event, fn]);
    };
    const join = () => socketConnection.emit("get-document", docId);
    let closed = false;
    const initializeEditor = async () => {
      const Quill = (await import("quill")).default;
      if (closed) return;
      type Upload = (this: { quill: Quill }, range: QuillRange, files: File[]) => void;
      const upload = (Quill.import("modules/uploader") as { DEFAULTS: { handler: Upload } }).DEFAULTS.handler;
      const quill = new Quill(editorRef.current!, {
        theme: "snow",
        formats: EDITOR_FORMATS,
        modules: {
          toolbar: EDITOR_TOOLBAR_OPTIONS,
          // Toolbar, dropped and pasted image files: inlined as Quill does, within the size limits.
          uploader: {
            handler(this: { quill: Quill }, range: QuillRange, files: File[]) {
              const problem = imageRejection(files.map((file) => file.size), deltaBytes(this.quill.getContents()));
              if (problem) toast.error(problem);
              else upload.call(this, range, files);
            },
          },
        },
      });

      quill.disable();
      quill.setText("Loading...");
      quillInstanceRef.current = quill;

      isQuillInitialized.current = true; // Mark as initialized

      // admitted: this connection got load-document, so the server takes this socket's events.
      // Edits made before that wait in the OtClient and are rebased onto the copy the rejoin brings.
      let admitted = false;
      let ot: OtClient | null = null;
      const send = (version: number, change: Delta) => {
        if (admitted) socketConnection.emit("send-changes", { version, ops: change.ops }, (v: number) => ot?.ack(v));
      };
      const emitCursorUpdate = (index: number | null) => {
        if (admitted) socketConnection.emit("update-cursor", index, docId);
      };

      // A null range means the editor lost focus: clear this user's caret for the others.
      quill.on("selection-change", (range: QuillRange | null) => {
        const index = range ? range.index : null;
        setCurrentUserCursorIndex(index);
        emitCursorUpdate(index);
      });

      // Each edit goes to the server right away; the server keeps and stores the document.
      quill.on("text-change", (delta, oldContents, source) => {
        if (source !== "user") return;
        const addsImage = delta.ops.some((op) => typeof op.insert === "object" && op.insert !== null && "image" in op.insert);
        if (addsImage && deltaBytes(quill.getContents()) > MAX_DOCUMENT_BYTES) {
          // Images the uploader did not see (an HTML paste): undone and never sent.
          quill.updateContents(delta.invert(oldContents), "silent");
          return void toast.error(TOO_LARGE_FOR_IMAGE);
        }
        ot?.local(new Delta(delta.ops));
        const range = quill.getSelection();
        if (range) emitCursorUpdate(range.index);
      });

      // receive-cursors handler
      listen("receive-cursors", (cursors) => {
        const filtered = cursors.filter(
          (c: { userId: string; username: string; cursorIndex: number }) =>
            c.userId !== userId
        );

        setUserCursors(
          filtered.map(
            (c: { userId: string; username: string; cursorIndex: number }) => ({
              ...c,

              color: userColor(c.username),
            })
          )
        );
      });

      listen("receive-changes", ({ version, ops }) => {
        if (ot) quill.updateContents(ot.remote(version, new Delta(ops)), "api");
      });

      // Shows the server copy, with this client's unacknowledged edits rebased onto it.
      const sync = (data: { ops: Delta["ops"] }, version: number, keep = true) => {
        const range = quill.getSelection();
        quill.setContents(ot!.reset(version, new Delta(data.ops), keep), "api");
        if (range) quill.setSelection(Math.min(range.index, quill.getLength() - 1), 0, "silent");
      };
      listen("document-resync", ({ data, version }) => sync(data, version));
      // Too large, or storage nearly full: the server kept its copy, so this client's pending edits go.
      listen("document-refused", ({ message, data, version }) => {
        toast.error(message);
        sync(data, version, false);
      });

      // The first open, and every rejoin after a reconnect.
      listen("load-document", (document) => {
        admitted = true;
        if (ot) sync(document.data, document.version);
        else {
          ot = otRef.current = new OtClient(document.version, new Delta(document.data.ops), send);
          quill.setContents(document.data, "api");
        }
        loaded.current = true;
        quill.enable();
        setEditable(true);
        setTitle(document.title);
        setRole(document.role);
        // Report a cursor only if the editor already has a selection; otherwise others see none
        const initialRange = quill.getSelection();
        if (initialRange) emitCursorUpdate(initialRange.index);
      });

      // Read-only until the server admits the next connection.
      listen("disconnect", () => {
        admitted = false;
        quill.disable();
        setEditable(false);
      });

      // Join now and again after every reconnect: a new server-side socket starts outside the document.
      join();
      listen("connect", join);

      quill.root.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          setTimeout(() => {
            const range = quill.getSelection();
            if (range) emitCursorUpdate(range.index);
          }, 0);
        }
      });
    };

    initializeEditor();

    return () => {
      closed = true;
      listeners.forEach(([event, fn]) => socketConnection.off(event, fn));
      quillInstanceRef.current = null;
      isQuillInitialized.current = false;
    };
  }, [socketConnection, docId, userId]);

  // One title send in flight at a time, latest value wins, so the stored title ends as typed
  const sendTitle = useMemo(
    () =>
      socketConnection &&
      createTitleSender((value, settled) =>
        socketConnection.timeout(TITLE_ACK_TIMEOUT).emit("update-title", value, () => settled())
      ),
    [socketConnection]
  );
  const handleTitleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = event.target.value.slice(0, TITLE_MAX);
    setTitle(newTitle);
    if (editable) sendTitle?.(newTitle);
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
      // The server lists each user once; hide the current user.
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

    // Measured on every draw: the toolbar above the container changes height when it wraps
    const containerRect = quill.container.getBoundingClientRect();
    const layerRect = cursorsLayer.getBoundingClientRect();

    // Clear previous cursors
    cursorsLayer.innerHTML = "";

    userCursors?.forEach(({ username, cursorIndex, color }) => {
      try {
        const bounds = quill.getBounds(cursorIndex);
        if (!bounds) return;

        // Shift by the container's offset inside the cursors layer
        const { top: finalTop, left: finalLeft } = cursorPosition(bounds, containerRect, layerRect);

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
      } catch {
        // Drawing cursors is best effort: skip one Quill cannot place.
      }
    });
  }, [userCursors]);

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
    const containerRect = quill.container.getBoundingClientRect();
    const layerRect = cursorsLayer.getBoundingClientRect();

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
          const { top: finalTop, left: finalLeft } = cursorPosition(bounds, containerRect, layerRect);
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
    } catch {
      // Drawing cursors is best effort: skip one Quill cannot place.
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
      <div className="w-full h-page flex flex-col items-center justify-center gap-4 p-page text-center">
        <h3 className="text-lms-purple-500">This document is not available</h3>
        <p className="label">It may have been deleted, or you no longer have access to it.</p>
        <Link href="/dashboard" className="label text-lms-purple-600 hover:underline">
          Go to your dashboard
        </Link>
      </div>
    );

  const ready = role !== undefined; // load-document has arrived
  return (
    <div className="max-w-full container documentEditor">
      {!ready && (
        <LoadingSpinner
          text={connection === "retrying" ? "Cannot connect to the server. Retrying..." : "Loading document..."}
        />
      )}
      {ready && connection === "retrying" && (
        <p role="status" className="label w-full bg-yellow-100 text-yellow-900 text-center py-2 print:hidden">
          Connection lost. Reconnecting...
        </p>
      )}
      {/* Mounted from the start (Quill needs editorRef), shown once the document is loaded */}
      <div className={ready ? undefined : "hidden"}>
        <div className="documentHeader">
          {role && (
            <Link href={documentBackUrl(docId, role)} className="label-sm text-lms-purple-600 hover:underline">
              Back to the course
            </Link>
          )}
          <input
            type="text"
            value={title}
            onChange={handleTitleChange}
            disabled={!editable}
            maxLength={TITLE_MAX}
            placeholder="Untitled document"
            aria-label="Document title"
            title={title || undefined}
            className="docTitle"
          />{" "}
          <div className="activeUsers">
            <h3>Active Editors</h3>
            <ul>
              {activeUsers?.map((user) => (
                <li
                  key={user.userId}
                  style={{ color: userColor(user.username) }}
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
    </div>
  );
};

export default TextEditorPage;
