import type Delta from "quill-delta";
import type { Socket, SocketReservedEvents } from "socket.io-client";
import type { CourseRole } from "./course.types";

type Ops = Delta["ops"];
// A change based on, or a copy of, the server's document at `version`.
export type DocumentChange = { version: number; ops: Ops };
export type DocumentCopy = { data: { ops: Ops }; version: number };
export type DocumentUser = { userId: string; username: string };
export type DocumentCursor = DocumentUser & { cursorIndex: number };
export type LoadedDocument = DocumentCopy & { _id: string; role: CourseRole; title: string };

// The course document's Socket.IO events (server/src/features/documents/documents.socket.js).
export interface DocumentServerEvents {
  "user-info": (user: { id: string; username: string }) => void;
  "load-document": (doc: LoadedDocument) => void;
  // One entry per user in the document, and the cursors of those whose editor has focus.
  "active-users": (users: DocumentUser[]) => void;
  "receive-cursors": (cursors: DocumentCursor[]) => void;
  "receive-changes": (change: DocumentChange) => void;
  "document-resync": (copy: DocumentCopy) => void;
  "document-refused": (refusal: DocumentCopy & { message: string }) => void;
  "document-title-updated": (title: string) => void;
  "document-error": (message: string) => void;
  "document-revoked": () => void;
}

export interface DocumentClientEvents {
  "request-user-info": () => void;
  "get-document": (docId: string) => void;
  // null clears this user's cursor; ignored unless docId is the document this socket is in.
  "update-cursor": (index: number | null, docId: string) => void;
  "send-changes": (change: DocumentChange, ack: (version: number) => void) => void;
  "save-document": (ack?: () => void) => void;
  "update-title": (title: string, ack: () => void) => void;
}

export type DocumentSocket = Socket<DocumentServerEvents, DocumentClientEvents>;
// Everything a DocumentSocket can listen to, connect and disconnect included.
export type DocumentListenEvents = DocumentServerEvents & SocketReservedEvents;
