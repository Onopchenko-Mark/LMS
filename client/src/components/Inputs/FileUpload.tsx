"use client";
import { Accept, useDropzone } from "react-dropzone";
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
  const onDrop = (acceptedFiles: File[]) => {
    acceptedFiles = acceptedFiles.map((file) => {
      const extension = file.name.split(".").pop();
      const mimeType = extensionToMimeType[extension as string] || file.type;
      return new File([file], file.name, { type: mimeType });
    });
    const total = [...files, ...acceptedFiles].reduce((sum, f) => sum + f.size, 0);
    if (total > MAX_UPLOAD_MB * 1024 * 1024)
      return toast.error(`Files can add up to at most ${MAX_UPLOAD_MB} MB per upload.`);
    setFiles((prev) => [...prev, ...acceptedFiles]);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles, // Limit number of files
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
            key={file.name}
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
