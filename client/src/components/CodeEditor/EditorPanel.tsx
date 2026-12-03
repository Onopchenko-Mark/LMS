import { Editor, loader } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import { useEffect } from "react";
import { EditorFile, LANGUAGE_CONFIG } from "./constants";
import useEditor from "./EditorContext";
import SaveButton from "./SaveButton";
import RevertButton from "./RevertButton";
import { fileName } from "./EditorNavigation";
import { defineTheme, THEME_NAME } from "./theme";

// Monaco is served from this app (copied into public/ by scripts/copy-monaco.mjs), not a CDN
loader.config({ paths: { vs: "/monaco/vs" } });

// One Monaco model per exercise file, so each file keeps its own undo history
const modelPath = (exerciseId: string, file: EditorFile) => `inmemory://exercise/${exerciseId}/${file}`;

const EditorPanel = () => {
  const {
    exercise,
    isFileEdited,
    onChange,
    isInstructor,
    selectedFile,
    handleMount,
    monaco,
  } = useEditor();

  // Drops this exercise's models on leaving it, so a later visit starts from the server content
  const exerciseId = exercise?._id;
  useEffect(() => {
    if (!monaco || !exerciseId) return;
    // The Monaco type resolves to any here (its editor.api subpath is not exported), so type the models
    return () =>
      (monaco.editor.getModels() as editor.ITextModel[])
        .filter(({ uri }) => uri.scheme === "inmemory" && uri.authority === "exercise" && uri.path.startsWith(`/${exerciseId}/`))
        .forEach((model) => model.dispose());
  }, [monaco, exerciseId]);

  if (!exercise) return null;

  const fileType =
    selectedFile === "ReadMe" ? "markdown" : selectedFile === "description" ? "text" : exercise.language;
  const editorLanguage =
    fileType === "markdown" || fileType === "text" ? fileType : LANGUAGE_CONFIG[exercise.language].monacoLanguage;

  return (
    <div className="flex min-w-0 flex-col bg-lms-black-600 max-lg:h-[65vh] lg:min-h-0">
      {/* Header */}
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2">
        <div className="truncate text-sm font-medium text-white/80">
          {fileName(selectedFile, fileType)}
          {isFileEdited && <span className="text-lms-black-100"> (edited)</span>}
        </div>
        <div className="flex items-center gap-2">
          {isFileEdited && <RevertButton />}
          {isInstructor && <SaveButton />}
        </div>
      </div>

      {/* Editor */}
      <div className="min-h-0 flex-1">
        <Editor
          path={modelPath(exercise._id, selectedFile)}
          language={editorLanguage}
          value={exercise[selectedFile]}
          onChange={onChange}
          beforeMount={defineTheme}
          theme={THEME_NAME}
          onMount={handleMount}
          loading={<div className="label-sm text-white/60">Loading editor...</div>}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineHeight: 22,
            automaticLayout: true,
            scrollBeyondLastLine: false,
            wordWrap: "on",
            wrappingIndent: "indent",
            padding: { top: 16, bottom: 16 },
            lineNumbersMinChars: 3,
            renderWhitespace: "selection",
            fontFamily: '"JetBrains Mono", "Fira Code", "SF Mono", Menlo, Consolas, monospace',
            fontLigatures: true,
            cursorBlinking: "smooth",
            smoothScrolling: true,
            contextmenu: true,
            renderLineHighlight: "line",
            overviewRulerLanes: 0,
            hideCursorInOverviewRuler: true,
            roundedSelection: true,
            scrollbar: {
              verticalScrollbarSize: 8,
              horizontalScrollbarSize: 8,
            },
          }}
        />
      </div>
    </div>
  );
};

export default EditorPanel;
