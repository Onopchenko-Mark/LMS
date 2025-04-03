import { Editor } from "@monaco-editor/react";
import { CodeLanguage, LANGUAGE_CONFIG } from "./constants";
import useEditor from "./EditorContext";
import { useEffect, useState } from "react";
import { FileCode } from "lucide-react";
import SaveButton from "./SaveButton";

const languageToCommentMap: Record<CodeLanguage, string> = {
  javascript: "//",
  python: "#",
  java: "//",
};

const EditorPanel = () => {
  const { exercise, handleMount, saveCode } = useEditor();
  const [code, setCode] = useState("");

  if (!exercise) return null;
  const { language, title, description, starterCode, testingCode } = exercise;

  // Set the initial code state
  useEffect(() => {
    // Format the code with comments
    const commentSymbol = languageToCommentMap[language];
    const formattedCode = `${commentSymbol} ${title}\n\n${commentSymbol} ${description}\n\n${commentSymbol} Starter Code\n${starterCode}\n\n${commentSymbol} Testing Code (this will be invisible to your students)\n${testingCode}`;

    setCode(formattedCode);
  }, [exercise]);

  return (
    <div className="h-full w-full relative rounded-xl p-4 bg-black overflow-hidden ring-1 ring-white/[0.05] outline outline-gray-800/50 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-6 h-6 rounded-lg ring-gray-800/50 bg-gray-800/50">
            <FileCode className="w-4 h-4 text-white" />
          </div>
          <div className="label-sm text-white/80">Editor</div>
        </div>
        <SaveButton saveCode={saveCode} />
      </div>

      {/* Editor */}
      <Editor
        language={LANGUAGE_CONFIG[language].monacoLanguage}
        value={code}
        onChange={(newValue) => setCode(newValue || "")}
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
