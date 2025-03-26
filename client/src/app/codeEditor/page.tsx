"use client";

import EditorHeader from "./EditorHeader";
import OutputPanel from "./OutputPanel";
import EditorPanel from "./EditorPanel";
import { EditorContextProvider } from "./EditorContext";

const CodeEditorPage = () => {
  return (
    <EditorContextProvider>
      <div className="p-page w-full h-full pt-[10vh] pr-[20%]">
        <CodeEditorPanel />
      </div>
    </EditorContextProvider>
  );
};

export default CodeEditorPage;

const CodeEditorPanel = () => {
  return (
    <div className="w-full h-full flex flex-col gap-4 ">
      <EditorHeader />
      <div className="grid grid-cols-2 items-start gap-4">
        <EditorPanel />
        <OutputPanel />
      </div>
    </div>
  );
};
