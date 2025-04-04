import { Editor } from "@monaco-editor/react";
import { LANGUAGE_CONFIG } from "./constants";
import useEditor from "./EditorContext";
import { FileCode } from "lucide-react";
import SaveButton from "./SaveButton";
import RevertButton from "./RevertButton";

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

  const editorLanguage =
    selectedFile === "ReadMe"
      ? "markdown"
      : selectedFile === "description"
      ? "text"
      : LANGUAGE_CONFIG[exercise.language].monacoLanguage;

  return (
    <div className="h-full w-full relative rounded-xl p-4 bg-black overflow-hidden ring-1 ring-white/[0.05] outline outline-gray-800/50 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-6 h-6 rounded-lg ring-gray-800/50 bg-gray-800/50">
            <FileCode className="w-4 h-4 text-white" />
          </div>
          <div className="label-sm text-white/80 py-2">Editor</div>
        </div>

        <div className="flex items-center gap-2">
          {isFileEdited && <RevertButton />}

          {isInstructor && <SaveButton />}
        </div>
      </div>

      {/* Editor */}
      <Editor
        language={editorLanguage}
        value={exercise[selectedFile]}
        onChange={onChange}
        theme="vs-dark"
        onMount={handleMount}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          automaticLayout: true,
          scrollBeyondLastLine: false,
          padding: { top: 16, bottom: 16 },
          renderWhitespace: "selection",
          fontFamily: '"Fira Code", "Cascadia Code", Consolas, monospace',
          fontLigatures: true,
          cursorBlinking: "smooth",
          smoothScrolling: true,
          contextmenu: true,
          renderLineHighlight: "all",
          lineHeight: 1.6,
          letterSpacing: 0.5,
          roundedSelection: true,
          scrollbar: {
            verticalScrollbarSize: 8,
            horizontalScrollbarSize: 8,
          },
        }}
      />
    </div>
  );
};

export default EditorPanel;
