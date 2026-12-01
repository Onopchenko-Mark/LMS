import type { Monaco } from "@monaco-editor/react";

export const THEME_NAME = "coursenest-night";

// The app's navy and lavender palette (globals.css), with mint strings and amber numbers for contrast.
export const defineTheme = (monaco: Monaco) =>
  monaco.editor.defineTheme(THEME_NAME, {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "", foreground: "dfe3f5" },
      { token: "comment", foreground: "6b75a3", fontStyle: "italic" },
      { token: "keyword", foreground: "a9aee8" },
      { token: "string", foreground: "9fd8b4" },
      { token: "number", foreground: "f0b77c" },
      { token: "type", foreground: "7cc7e8" },
      { token: "type.identifier", foreground: "7cc7e8" },
      { token: "annotation", foreground: "7cc7e8" },
      { token: "delimiter", foreground: "8c92a7" },
      { token: "operator", foreground: "8c92a7" },
    ],
    colors: {
      "editor.background": "#12162e",
      "editor.foreground": "#dfe3f5",
      "editorLineNumber.foreground": "#4a5380",
      "editorLineNumber.activeForeground": "#a9aee8",
      "editor.lineHighlightBackground": "#1c2345",
      "editor.lineHighlightBorder": "#00000000",
      "editor.selectionBackground": "#6870c066",
      "editor.inactiveSelectionBackground": "#6870c033",
      "editorCursor.foreground": "#a9aee8",
      "editorIndentGuide.background1": "#232a52",
      "editorIndentGuide.activeBackground1": "#3c4577",
      "editorBracketMatch.background": "#6870c040",
      "editorBracketMatch.border": "#6870c0",
      // Matching brackets share a color by nesting depth: lavender, sky, mint
      ...Object.fromEntries(
        ["#a9aee8", "#7cc7e8", "#9fd8b4", "#a9aee8", "#7cc7e8", "#9fd8b4"].map((c, i) => [`editorBracketHighlight.foreground${i + 1}`, c])
      ),
      "editorWidget.background": "#1c2345",
      "editorWidget.border": "#323a60",
      "scrollbarSlider.background": "#606c9740",
      "scrollbarSlider.hoverBackground": "#606c9766",
      "scrollbarSlider.activeBackground": "#606c9799",
    },
  });
