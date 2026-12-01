"use client";

import useEditor from "./EditorContext";
import Image from "next/image";
import { SupportedFileTypes, EditorFile } from "./constants";
import { useCourseContext } from "@/context/CourseContext";
import { isStaff } from "@/utils/courseRole";

// The exercise's files: a column on large screens, a row of tabs on small ones.
const EditorNavigation = () => {
  const { exercise, isInstructor } = useEditor();
  // TAs see the hidden tests too; only the instructor edits the exercise
  const staff = isStaff(useCourseContext().role);

  if (!exercise) return null;

  return (
    <div className="flex min-w-0 flex-col gap-2 p-3">
      <div className="px-2 py-1 label-sm text-white/60">Files</div>
      <div className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col lg:overflow-x-visible lg:overflow-y-auto">
        <CodeEditorFile title="description" type={"text"} />
        <CodeEditorFile title="starterCode" type={exercise.language} />
        {staff && <CodeEditorFile title="testingCode" type={exercise.language} />}
        {isInstructor && <CodeEditorFile title="ReadMe" type={"markdown"} />}
      </div>
    </div>
  );
};

export default EditorNavigation;

export const fileName = (title: EditorFile, type: SupportedFileTypes) =>
  `${title.split("C")[0]}.${fileExtensions[type]}`;

type EditorFileProps = {
  title: EditorFile;
  type: SupportedFileTypes;
};

const CodeEditorFile = ({ title, type }: EditorFileProps) => {
  const { selectedFile, setSelectedFile } = useEditor();
  const selected = selectedFile === title;
  const name = fileName(title, type);

  return (
    <button
      type="button"
      title={name}
      aria-pressed={selected}
      className={`flex h-9 min-w-0 shrink-0 items-center gap-2 rounded-lg px-2 text-left text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-lms-purple-500 ${
        selected ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
      }`}
      onClick={() => setSelectedFile(title)}
    >
      <Image src={"/images/logos/" + type + ".svg"} alt="" width={18} height={18} className="shrink-0" />
      <span className="truncate">{name}</span>
    </button>
  );
};

const fileExtensions: Record<SupportedFileTypes, string> = {
  python: "py",
  javascript: "js",
  java: "java",
  text: "txt",
  markdown: "md",
};
