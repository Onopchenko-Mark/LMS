"use client";
import Image from "next/image";
import useEditor from "./EditorContext";

const EditorHeader = () => {
  const { exercise } = useEditor();

  return (
    <div className="flex items-center gap-4">
      <div className="h-fit w-fit rounded-lg bg-white/60 shadow-medium border border-white/50 backdrop-blur-lg flex justify-center items-center transition hover:bg-white/80 active:scale-95">
        <Image
          src={"/images/logos/" + exercise?.language + ".svg"}
          alt="Logo"
          width={48}
          height={48}
        />
      </div>
      <h3 className="text-lms-black-300">
        {exercise?.title} Exercise Code Editor
      </h3>
    </div>
  );
};

export default EditorHeader;
