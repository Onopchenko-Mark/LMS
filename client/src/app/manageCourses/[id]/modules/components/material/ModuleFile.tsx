"use client";
import File from "@/schema/file.types";
import ModuleMaterial from "./ModuleMaterial";
import {
  File as DefaultFileIcon, // Renamed to avoid conflicts
  FileText,
  FileCode,
  FileImage,
  FileVideo,
  FileMusic,
  FileArchive,
  FileSpreadsheet,
  FileSignature,
  FileSymlink,
  FileJson,
} from "lucide-react";
import { deleteFileFromModule } from "../../../../services/moduleService";
import { useCourseContext } from "@/app/manageCourses/CourseContext";
import Module from "@/schema/module.types";
import handleAxiosError from "@/utils/handleAxiosError";
import toast from "react-hot-toast";
import { useState } from "react";
import FileView from "@/components/Files/FileView";

type ModuleFileProps = {
  file: File;
  module: Module;
};

const ModuleFile = ({ file, module }: ModuleFileProps) => {
  const { course, fetchCourse } = useCourseContext();
  const { filename, contentType } = file;
  const [isViewing, setIsViewing] = useState(false);

  const FileIcon = contentTypeIcons[contentType] || DefaultFileIcon;

  const handleViewFile = async () => {
    setIsViewing(true);
  };

  const handleDeleteFile = async () => {
    if (!course) return;

    try {
      await deleteFileFromModule(course._id, module._id, file._id);
      toast.success(
        `File "${filename}" deleted successfully from ${module.title}`
      );
      // TODO: change so that only module is fetched
      fetchCourse(course._id);
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <>
      {isViewing && <FileView file={file} setIsViewing={setIsViewing} />}
      <ModuleMaterial
        title={filename}
        Icon={FileIcon}
        handleClick={handleViewFile}
        handleDelete={handleDeleteFile}
      />
    </>
  );
};

export default ModuleFile;

// Icons for different file types
const contentTypeIcons: Record<string, React.FC> = {
  "text/plain": FileText,
  "text/html": FileCode,
  "text/css": FileCode,
  "text/csv": FileSpreadsheet,
  "application/json": FileJson,
  "application/xml": FileCode,
  "application/javascript": FileCode,
  "application/typescript": FileCode,
  "application/x-python-code": FileCode,
  "application/java-archive": FileCode,
  "application/pdf": FileSignature,
  "application/msword": FileText,
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    FileText,
  "application/vnd.ms-excel": FileSpreadsheet,
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
    FileSpreadsheet,
  "application/vnd.ms-powerpoint": FileText,
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    FileText,
  "image/png": FileImage,
  "image/jpeg": FileImage,
  "image/gif": FileImage,
  "image/svg+xml": FileImage,
  "image/webp": FileImage,
  "audio/mpeg": FileMusic,
  "audio/wav": FileMusic,
  "audio/ogg": FileMusic,
  "video/mp4": FileVideo,
  "video/webm": FileVideo,
  "video/ogg": FileVideo,
  "application/zip": FileArchive,
  "application/x-rar-compressed": FileArchive,
  "application/x-7z-compressed": FileArchive,
  "application/x-tar": FileArchive,
  "application/octet-stream": DefaultFileIcon, // Default for unknown files
  "application/x-msdownload": FileSymlink,
};
