"use client";
import Editor from "@monaco-editor/react";
import { LANGUAGE_CONFIG } from "./constants";
import useEditor, { EditorContextProvider } from "./EditorContext";
import EditorHeader from "./EditorHeader";
import OutputPanel from "./OutputPanel";
import { useState, useEffect } from "react";

const CodeEditorPage = () => {
  return (
    <EditorContextProvider>
      <div className="p-page w-full h-full pt-[10vh]">
        <CodeEditorPanel />
      </div>
    </EditorContextProvider>
  );
};

export default CodeEditorPage;

const CodeEditorPanel = () => {
  const { language, handleMount, loadedCode, saveCode } = useEditor();
  const [code, setCode] = useState(LANGUAGE_CONFIG[language].defaultCode);

  // Update code state when loadedCode is retrieved from backend
  useEffect(() => {
    if (loadedCode !== null) {
      setCode(loadedCode);
    }
  }, [loadedCode]);

  return (
    <div className="w-full h-full flex flex-col gap-4">
      <EditorHeader />
      <div className="grid grid-cols-2 items-center gap-4">
        <div className="h-full w-full relative rounded-xl overflow-hidden ring-1 ring-white/[0.05]">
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
        <OutputPanel />
      </div>

      {/* Save Button */}
      <button onClick={saveCode} className="bg-blue-500 text-white ">
        Save Code
      </button>
    </div>
  );
};
