"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef } from "react";
import "quill/dist/quill.snow.css";
import "./TextEditorStyling.css";
import CursorsLayer from "@/components/DocumentEditor/CursorsLayer";
import DocumentHeader from "@/components/DocumentEditor/DocumentHeader";
import useCarets from "@/components/DocumentEditor/useCarets";
import useDocumentSession from "@/components/DocumentEditor/useDocumentSession";
import useDocumentSocket from "@/components/DocumentEditor/useDocumentSocket";
import usePresence from "@/components/DocumentEditor/usePresence";
import useQuillEditor from "@/components/DocumentEditor/useQuillEditor";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import { documentBackUrl } from "@/utils/courseRole";

const TextEditorPage = () => {
  const { id: docId } = useParams<{ id: string }>();
  const editorRef = useRef<HTMLDivElement | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);
  const { socket, connection, userId, otRef } = useDocumentSocket();
  const { role, editable, blocked, title, changeTitle } = useDocumentSession(socket);
  const { activeUsers, cursors } = usePresence(socket, userId);
  const { quillRef, cursorIndex } = useQuillEditor(editorRef, socket, userId, docId, otRef);
  const carets = useCarets(quillRef, layerRef, cursors, cursorIndex, userId);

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
        <DocumentHeader
          backUrl={role ? documentBackUrl(docId, role) : undefined}
          title={title}
          editable={editable}
          onTitleChange={changeTitle}
          activeUsers={activeUsers}
        />
        <div className="editor">
          <div ref={editorRef}></div>
          <CursorsLayer carets={carets} layerRef={layerRef} />
        </div>
      </div>
    </div>
  );
};

export default TextEditorPage;
