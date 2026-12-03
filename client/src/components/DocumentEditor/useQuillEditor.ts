import { RefObject, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import type Quill from "quill";
import type { Range as QuillRange } from "quill";
import Delta from "quill-delta";
import type { DocumentCopy, DocumentSocket } from "@/schema/document.types";
import { deltaBytes, imageRejection, MAX_DOCUMENT_BYTES, TOO_LARGE_FOR_IMAGE } from "@/utils/documentLimits";
import { EDITOR_FORMATS } from "@/utils/editorFormats";
import { OtClient } from "@/utils/otClient";
import listen from "./listen";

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

// Builds Quill in editorRef once the socket is connected and the user is known, joins the
// document (again after every reconnect) and keeps the editor and the server copy in step through
// an OtClient in otRef. Returns the editor and this user's caret index (null without focus).
export default function useQuillEditor(
  editorRef: RefObject<HTMLDivElement | null>,
  socket: DocumentSocket | null,
  userId: string | null,
  docId: string,
  otRef: RefObject<OtClient | null>
) {
  const quillRef = useRef<Quill | null>(null);
  const [cursorIndex, setCursorIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!editorRef.current || !socket?.connected || !userId) return;
    const removers: Array<() => void> = [];
    let closed = false;
    const join = () => socket.emit("get-document", docId);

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
      quillRef.current = quill;

      // admitted: this connection got load-document, so the server takes this socket's events.
      // Edits made before that wait in the OtClient and are rebased onto the copy the rejoin brings.
      let admitted = false;
      let ot: OtClient | null = null;
      const send = (version: number, change: Delta) => {
        if (admitted) socket.emit("send-changes", { version, ops: change.ops }, (v) => ot?.ack(v));
      };
      const emitCursor = (index: number | null) => {
        if (admitted) socket.emit("update-cursor", index, docId);
      };
      const emitSelection = () => {
        const range = quill.getSelection();
        if (range) emitCursor(range.index);
      };

      // A null range means the editor lost focus: clear this user's caret for the others.
      quill.on("selection-change", (range: QuillRange | null) => {
        const index = range ? range.index : null;
        setCursorIndex(index);
        emitCursor(index);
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
        emitSelection();
      });

      // Shows the server copy, with this client's unacknowledged edits rebased onto it.
      const sync = ({ data, version }: DocumentCopy, keep = true) => {
        const range = quill.getSelection();
        quill.setContents(ot!.reset(version, new Delta(data.ops), keep), "api");
        if (range) quill.setSelection(Math.min(range.index, quill.getLength() - 1), 0, "silent");
      };

      removers.push(
        listen(socket, {
          "receive-changes": ({ version, ops }) => {
            if (ot) quill.updateContents(ot.remote(version, new Delta(ops)), "api");
          },
          "document-resync": (copy) => sync(copy),
          // Too large, or storage nearly full: the server kept its copy, so this client's pending edits go.
          "document-refused": ({ message, ...copy }) => {
            toast.error(message);
            sync(copy, false);
          },
          // The first open, and every rejoin after a reconnect.
          "load-document": (doc) => {
            admitted = true;
            if (ot) sync(doc);
            else {
              ot = otRef.current = new OtClient(doc.version, new Delta(doc.data.ops), send);
              quill.setContents(new Delta(doc.data.ops), "api");
            }
            quill.enable();
            // Report a cursor only if the editor already has a selection; otherwise others see none
            emitSelection();
          },
          // Read-only until the server admits the next connection.
          disconnect: () => {
            admitted = false;
            quill.disable();
          },
          // Join again after every reconnect: a new server-side socket starts outside the document.
          connect: join,
        })
      );
      join();

      quill.root.addEventListener("keydown", (event) => {
        if (event.key === "Enter") setTimeout(emitSelection, 0);
      });
    };

    initializeEditor();
    return () => {
      closed = true;
      removers.forEach((remove) => remove());
      quillRef.current = null;
    };
  }, [editorRef, socket, userId, docId, otRef]);

  return { quillRef, cursorIndex };
}
