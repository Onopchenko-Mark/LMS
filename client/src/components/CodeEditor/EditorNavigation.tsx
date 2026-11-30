"use client";

import { Compass } from "lucide-react";
import useEditor from "./EditorContext";
import Image from "next/image";
import { SupportedFileTypes, EditorFile } from "./constants";
import { useCourseContext } from "@/context/CourseContext";
import { isStaff } from "@/utils/courseRole";

const EditorNavigation = () => {
  const { exercise, isInstructor } = useEditor();
  // TAs see the hidden tests too; only the instructor edits the exercise
  const staff = isStaff(useCourseContext().role);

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
        <CodeEditorFile title="description" type={"text"} />
        <CodeEditorFile title="starterCode" type={exercise.language} />
        {staff && <CodeEditorFile title="testingCode" type={exercise.language} />}
        {isInstructor && <CodeEditorFile title="ReadMe" type={"markdown"} />}
      </div>
    </div>
  );
};

export default EditorNavigation;

type EditorFileProps = {
  title: EditorFile;
  type: SupportedFileTypes;
};

const CodeEditorFile = ({ title, type }: EditorFileProps) => {
  const { selectedFile, setSelectedFile } = useEditor();

  return (
    <div
      className={`w-full bg-lms-black-400 rounded-lg p-2 outline flex items-center cursor-pointer button-hover-effect gap-2 ${
        selectedFile === title
          ? "bg-lms-black-500 outline-white/50"
          : "outline-lms-black-200"
      }`}
      onClick={() => setSelectedFile(title)}
    >
      <Image
        src={"/images/logos/" + type + ".svg"}
        alt="Logo"
        width={24}
        height={24}
      />
      <div className="label-sm text-white">
        {title.split("C")[0]}.{fileExtensions[type]}
      </div>
    </div>
  );
};

const fileExtensions: Record<SupportedFileTypes, string> = {
  python: "py",
  javascript: "js",
  java: "java",
  text: "txt",
  markdown: "md",
};
