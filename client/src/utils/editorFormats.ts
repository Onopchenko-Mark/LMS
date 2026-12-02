// Quill formats the document editor registers. Everything in Quill's full build except
// "video" (an unsandboxed iframe to any URL) and "formula" (needs KaTeX, never loaded).
// Keep equal to EDITOR_FORMATS in server/src/features/documents/docState.js.
export const EDITOR_FORMATS = [
  "align", "background", "blockquote", "bold", "code", "code-block", "color", "direction",
  "font", "header", "image", "indent", "italic", "link", "list", "script", "size", "strike",
  "underline",
];
