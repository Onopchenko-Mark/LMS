"use client";
import { Accept, FileRejection, useDropzone } from "react-dropzone";
import toast from "react-hot-toast";
import {
  FileBox as FileIcon,
  Image as ImageIcon,
  FileQuestion as OtherIcon,
  X as CloseIcon,
} from "lucide-react";

const extensionToMimeType: Record<string, string> = {
  js: "application/javascript",
  py: "text/x-python-script",
  java: "text/x-java-source",
};

// The production proxy refuses request bodies over 10 MB (the server allows 9 MB per file).
const MAX_UPLOAD_MB = 9;
// The server takes at most 5 files per upload request (multer array("files", 5)).
export const MAX_UPLOAD_FILES = 5;

// One line explaining why react-dropzone left files out of a drop.
const rejectionMessage = (rejections: FileRejection[], maxFiles?: number, accept?: Accept) => {
  const codes = rejections.flatMap((r) => r.errors.map((e) => e.code));
  if (codes.includes("too-many-files"))
    return maxFiles === 1 ? "Only one file can be added here." : `You can add up to ${maxFiles} files at a time.`;
  const what = rejections.length === 1 ? `${rejections[0].file.name} was not added` : `${rejections.length} files were not added`;
  if (codes.includes("file-invalid-type") && accept)
    return `${what}: only ${Object.values(accept).flat().join(", ")} files are accepted.`;
  return `${what}: ${rejections[0].errors[0]?.message ?? "it cannot be uploaded here"}`;
};

// Rows are keyed per File object: names repeat (same file picked twice, same name in two folders).
const fileKeys = new WeakMap<File, number>();
let lastFileKey = 0;
const fileKey = (file: File) => {
  if (!fileKeys.has(file)) fileKeys.set(file, ++lastFileKey);
  return fileKeys.get(file)!;
};

type FileUploadProps = {
  files: File[];
  setFiles: React.Dispatch<React.SetStateAction<File[]>>;
  maxFiles?: number;
  acceptedFiles?: Accept;
};

const FileUpload: React.FC<FileUploadProps> = ({
  files,
  setFiles,
  maxFiles,
  acceptedFiles,
}) => {
  const onDrop = (dropped: File[], rejections: FileRejection[]) => {
    if (rejections.length) toast.error(rejectionMessage(rejections, maxFiles, acceptedFiles));
    if (!dropped.length) return;
    const typed = dropped.map((file) => {
      const extension = file.name.split(".").pop();
      const mimeType = extensionToMimeType[extension as string] || file.type;
      return new File([file], file.name, { type: mimeType });
    });
    // A single-file slot swaps its file; otherwise the limit is on the total held.
    const next = maxFiles === 1 ? typed : [...files, ...typed];
    if (maxFiles && next.length > maxFiles)
      return toast.error(`You can add up to ${maxFiles} files here.`);
    const total = next.reduce((sum, f) => sum + f.size, 0);
    if (total > MAX_UPLOAD_MB * 1024 * 1024)
      return toast.error(`Files can add up to at most ${MAX_UPLOAD_MB} MB per upload.`);
    setFiles(next);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles, // Per drop; onDrop checks the total held
    multiple: maxFiles !== 1,
    accept: acceptedFiles, // Accept only specific file types
  });

  const handleDeleteFile = (e: React.MouseEvent<SVGSVGElement>, file: File) => {
    e.stopPropagation();
    setFiles((prev) => prev.filter((f) => f !== file));
  };

  return (
    <div
      {...getRootProps()}
      className="w-full outline outline-lms-purple-500 p-8 rounded-lg text-center cursor-pointer flex flex-col gap-8"
    >
      <input {...getInputProps()} />

      {isDragActive ? (
        <div className="label">Drop the files here...</div>
      ) : (
        <div className="label-sm">
          Drag & drop files here, or click to select files
        </div>
      )}

      {/* Display selected files */}
      <ul className="w-full gap-2 flex flex-col items-start justify-start">
        {files.map((file) => (
          <li
            className="relative w-full grid grid-cols-[1fr_6fr_1fr] gap-2 items-center bg-white/10 outline outline-2 outline-white/50 cursor-pointer inner-shadow-sm before:rounded-[inherit] shadow-medium button-hover-effect p-2 rounded-md"
            key={fileKey(file)}
            data-testid="file-upload-row"
          >
            {file.type.includes("image") ? (
              <ImageIcon size={24} color="var(--purple-600)" />
            ) : file.type.includes("pdf") ? (
              <FileIcon size={24} color="var(--purple-600)" />
            ) : (
              <OtherIcon size={24} color="var(--purple-600)" />
            )}
            <div className="label-sm text-lms-purple-600 overflow-hidden whitespace-nowrap text-ellipsis text-start">
              {file.name}
            </div>
            <CloseIcon
              size={24}
              color="var(--purple-600)"
              onClick={(e) => handleDeleteFile(e, file)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FileUpload;
