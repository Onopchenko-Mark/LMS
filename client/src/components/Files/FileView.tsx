"use client";
import { Undo2 } from "lucide-react";
import Image from "next/image";
import File from "@/schema/file.types";
import useBodyScrollLock from "@/hooks/useBodyScrollLock";

type FileViewProps = {
  file: File;
  setIsViewing: React.Dispatch<React.SetStateAction<boolean>>;
};

const FileView = ({ file, setIsViewing }: FileViewProps) => {
  useBodyScrollLock();
  // The server sends the type it serves the file as: only text/plain and PDF open in the frame.
  const inFrame = ["text/plain", "application/pdf"].includes(file.contentType);
  const isImage = file.contentType.startsWith("image/");
  const fileUrl = `${process.env.NEXT_PUBLIC_SERVER_URL}${file.url}`;

  return (
    <div
      className="fixed inset-0 z-[99999] backdrop-blur-sm"
      style={{
        background:
          "radial-gradient(105.86% 61.37% at 50% 50%, rgba(0, 0, 0, 0.60) 0%, rgba(58, 58, 58, 0.60) 100%)",
      }}
    >
      {/* Back to Course Button */}
      {/* Focused on open, so a keyboard user can close the overlay straight away */}
      <button
        type="button"
        autoFocus
        className="fixed bottom-8 right-8 mx-auto h-fit w-fit p-4 bg-white/90 rounded shadow-medium border border-white/80 backdrop-blur-lg flex justify-center items-center transition hover:bg-white active:scale-95 button-hover-effect gap-4 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-lms-purple-500"
        onClick={(e) => {
          e.stopPropagation();
          setIsViewing(false);
        }}
      >
        <Undo2 aria-hidden color="var(--purple-600)" />
        <span className="label text-lms-purple-600">Back to Course</span>
      </button>

      {inFrame ? (
        // An opaque sheet behind the frame: a plain-text document paints no background of its
        // own. The wrapper stays unpositioned so the fixed Back button still paints above it.
        <div className="w-full h-full p-4 pb-28 sm:p-8 sm:pb-28">
          <iframe
            src={fileUrl}
            title={file.filename}
            className="block w-full h-full rounded bg-white shadow-medium"
            style={{ border: "none", colorScheme: "light" }}
          />
        </div>
      ) : isImage ? (
        <div className="w-full h-full flex flex-col justify-center items-center gap-4">
          <h3 className="text-white p-4 bg-white/40 rounded shadow-medium border border-white/80 backdrop-blur-lg">
            {file.filename}
          </h3>
          <Image
            src={fileUrl}
            alt={file.filename}
            unoptimized // the optimizer fetches without the user's cookie (and cannot reach the API in Docker)
            width={1200}
            height={800}
            className="max-w-[90%] max-h-[80vh] object-contain"
            style={{ width: "auto", height: "auto" }}
          />
        </div>
      ) : (
        <div className="w-full h-full flex justify-center items-center">
          <a
            href={fileUrl}
            className="text-white p-4 bg-white/40 rounded shadow-medium border border-white/80 backdrop-blur-lg underline"
          >
            Download {file.filename}
          </a>
        </div>
      )}
    </div>
  );
};

export default FileView;
