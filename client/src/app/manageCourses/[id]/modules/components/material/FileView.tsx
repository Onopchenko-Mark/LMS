import File from "@/schema/file.types";
import { Undo2 } from "lucide-react";

type FileViewProps = {
  file: File;
  setIsViewing: React.Dispatch<React.SetStateAction<boolean>>;
};

const FileView = ({ file, setIsViewing }: FileViewProps) => {
  const { isPlainText, isImage, isPDF } = getFileType(file);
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
      <div
        className="fixed bottom-8 right-8 mx-auto h-fit w-fit p-4 bg-white/90 rounded shadow-medium border border-white/80 backdrop-blur-lg flex justify-center items-center transition hover:bg-white active:scale-95 button-hover-effect gap-4 cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          setIsViewing(false);
        }}
      >
        <Undo2 color="var(--purple-600)" />
        <div className="label text-lms-purple-600">Back to Course</div>
      </div>

      {isPlainText || isPDF ? (
        <iframe
          src={fileUrl}
          width="100%"
          height="100%"
          style={{ border: "none" }}
          title={file.filename}
        />
      ) : isImage ? (
        <div className="w-full h-full flex flex-col justify-center items-center gap-4">
          <h3 className="text-white p-4 bg-white/40 rounded shadow-medium border border-white/80 backdrop-blur-lg">
            {file.filename}
          </h3>
          {/* Uploaded image of unknown size, served by the API; next/image adds nothing here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={fileUrl}
            alt={file.filename}
            className="max-w-[90%] max-h-[80vh] object-contain"
            style={{ width: "auto", height: "auto" }}
          />
        </div>
      ) : (
        <p>Unsupported file type</p>
      )}
    </div>
  );
};

export default FileView;

// UTILITIES
// Define common file type categories by extension
const textExtensions = [
  "txt",
  "md",
  "json",
  "csv",
  "html",
  "css",
  "js",
  "ts",
  "jsx",
  "tsx",
];
const imageExtensions = [
  "jpg",
  "jpeg",
  "png",
  "gif",
  "webp",
  "svg",
  "bmp",
  "tiff",
  "ico",
];
const documentExtensions = ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx"];
const videoExtensions = ["mp4", "webm", "mov", "avi", "mkv"];
const audioExtensions = ["mp3", "wav", "ogg", "flac", "m4a"];

/**
 * Determines the file type based on content type and extension.
 */
const getFileType = (file: File) => {
  const fileExtension = file.filename.split(".").pop()?.toLowerCase() || "";

  return {
    isPlainText:
      file.contentType.startsWith("text/") ||
      textExtensions.includes(fileExtension) ||
      file.contentType === "application/json",
    isImage:
      file.contentType.startsWith("image/") ||
      imageExtensions.includes(fileExtension),
    isPDF: file.contentType === "application/pdf" || fileExtension === "pdf",
    isVideo:
      file.contentType.startsWith("video/") ||
      videoExtensions.includes(fileExtension),
    isAudio:
      file.contentType.startsWith("audio/") ||
      audioExtensions.includes(fileExtension),
    isDocument:
      documentExtensions.includes(fileExtension) && fileExtension !== "pdf",
  };
};
