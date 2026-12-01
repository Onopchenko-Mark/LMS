import { Editor } from "@monaco-editor/react";
import { LANGUAGE_CONFIG } from "./constants";
import useEditor from "./EditorContext";
import SaveButton from "./SaveButton";
import RevertButton from "./RevertButton";
import { fileName } from "./EditorNavigation";
import { defineTheme, THEME_NAME } from "./theme";

const EditorPanel = () => {
  const {
    exercise,
    isFileEdited,
    onChange,
    isInstructor,
    selectedFile,
    handleMount,
  } = useEditor();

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
