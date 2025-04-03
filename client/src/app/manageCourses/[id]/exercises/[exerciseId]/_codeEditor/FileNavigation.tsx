"use client";

import { Compass } from "lucide-react";
import useEditor from "./EditorContext";
import Image from "next/image";
import { CodeLanguage, CodeLanguageExtensions } from "./constants";

const FileNavigation = () => {
  const { exercise } = useEditor();

  if (!exercise) return null;

  return (
    <div className="h-full bg-lms-black-400 rounded-xl p-4 outline outline-gray-800/50 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center gap-2 py-2">
        <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-[#12162e] ring-1 ring-gray-800/50">
          <Compass className="w-4 h-4 text-lms-purple-500" />
        </div>
        <div className="label-sm text-white/80">Files</div>
      </div>
      {/* File List */}
      <div className="relative bg-[#12162e] backdrop-blur-sm border border-[#313244] rounded-xl p-2 h-full overflow-auto label-sm flex flex-col gap-2">
        <EditorFile title="starterCode" language={exercise.language} />
        <EditorFile title="testingCode" language={exercise.language} />
      </div>
    </div>
  );
};

export default FileNavigation;

type EditorFileProps = {
  title: "starterCode" | "testingCode";
  language: CodeLanguage;
};

const EditorFile = ({ title, language }: EditorFileProps) => {
  const { selectedFile, setSelectedFile } = useEditor();

  return (
    <div
      className={`w-full bg-lms-black-400 rounded-lg p-2 outline  flex items-center cursor-pointer button-hover-effect ${
        selectedFile === title
          ? "bg-lms-black-500 outline-white/50"
          : "outline-lms-black-200"
      }`}
      onClick={() => setSelectedFile(title)}
    >
      <Image
        src={"/images/logos/" + language + ".svg"}
        alt="Logo"
        width={30}
        height={30}
      />
      <div className="label-sm text-white">
        {title.slice(0, title.indexOf("Code"))}.
        {CodeLanguageExtensions[language]}
      </div>
    </div>
  );
};
