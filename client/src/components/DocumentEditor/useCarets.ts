import { RefObject, useEffect, useState } from "react";
import type Quill from "quill";
import type { DocumentCursor } from "@/schema/document.types";
import cursorPosition from "@/utils/editorCursor";
import userColor from "@/utils/userColor";

export const OWN_CARET_COLOR = "#800080";
export type Caret = { key: string; label: string; color: string; own: boolean; top: number; left: number; height: number };

// Where to draw the other users' carets and this user's own ("You", at the editor's selection) in
// the cursors layer. Measured again whenever a cursor moves and 200 ms after the window resizes.
export default function useCarets(
  quillRef: RefObject<Quill | null>,
  layerRef: RefObject<HTMLDivElement | null>,
  cursors: DocumentCursor[],
  cursorIndex: number | null,
  userId: string | null
) {
  const [carets, setCarets] = useState<Caret[]>([]);
  const [resized, setResized] = useState(0);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setResized((n) => n + 1), 200);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const quill = quillRef.current;
    const layer = layerRef.current;
    if (!quill || !layer) return;
    // Measured on every draw: the toolbar above the container changes height when it wraps
    const containerRect = quill.container.getBoundingClientRect();
    const layerRect = layer.getBoundingClientRect();
    const place = (caret: Omit<Caret, "top" | "left" | "height">, index: number) => {
      // Drawing carets is best effort: skip one Quill cannot place.
      try {
        const bounds = quill.getBounds(index);
        return bounds ? [{ ...caret, ...cursorPosition(bounds, containerRect, layerRect), height: bounds.height }] : [];
      } catch {
        return [];
      }
    };
    const next = cursors.flatMap((c, i) =>
      place({ key: `${i}:${c.userId}`, label: c.username, color: userColor(c.username), own: false }, c.cursorIndex)
    );
    const selection = userId === null ? null : quill.getSelection();
    if (selection) next.push(...place({ key: "own", label: "You", color: OWN_CARET_COLOR, own: true }, selection.index));
    setCarets(next);
  }, [quillRef, layerRef, cursors, cursorIndex, userId, resized]);

  return carets;
}
