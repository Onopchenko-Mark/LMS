import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import type { CourseRole } from "@/schema/course.types";
import type { DocumentSocket } from "@/schema/document.types";
import { createTitleSender } from "@/utils/titleSender";
import listen from "./listen";

// A title send not acknowledged by then (e.g. the socket is not in the document) frees the next one.
const TITLE_ACK_TIMEOUT = 5000;
// Matches the server's limit on update-title (documents.socket.js).
export const TITLE_MAX = 200;

// What the server says about this connection to the document: the caller's role (set once
// load-document has arrived), whether it takes edits now, whether the document is refused, and
// the title, which syncs both ways.
export default function useDocumentSession(socket: DocumentSocket | null) {
  const [role, setRole] = useState<CourseRole>();
  // True while this connection is admitted to the document (from load-document to a disconnect).
  const [editable, setEditable] = useState(false);
  // Set when the server refuses the document before it loads (missing, or no access).
  const [blocked, setBlocked] = useState(false);
  const [title, setTitle] = useState("");

  useEffect(() => {
    if (!socket) return;
    let loaded = false;
    return listen(socket, {
      "load-document": (doc) => {
        loaded = true;
        setEditable(true);
        setTitle(doc.title);
        setRole(doc.role);
      },
      disconnect: () => setEditable(false),
      "document-error": (message) => (loaded ? toast.error(message) : setBlocked(true)),
      // Removed from the course or left it: the server no longer relays or saves this document.
      "document-revoked": () => setBlocked(true),
      "document-title-updated": setTitle,
    });
  }, [socket]);

  // One title send in flight at a time, latest value wins, so the stored title ends as typed
  const sendTitle = useMemo(
    () =>
      socket &&
      createTitleSender((value, settled) => socket.timeout(TITLE_ACK_TIMEOUT).emit("update-title", value, () => settled())),
    [socket]
  );
  const changeTitle = (value: string) => {
    const next = value.slice(0, TITLE_MAX);
    setTitle(next);
    if (editable) sendTitle?.(next);
  };

  return { role, editable, blocked, title, changeTitle };
}
