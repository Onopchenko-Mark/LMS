import { useState } from "react";
import FileView from "@/components/Files/FileView";
import File from "@/schema/file.types";
import Assignment from "@/schema/assignment.types";
import {
  File as DefaultFileIcon,
  FileArchive,
  FileCode,
  FileImage,
  FileJson,
  FileMusic,
  FileSignature,
  FileSpreadsheet,
  FileSymlink,
  FileText,
  FileVideo,
} from "lucide-react";
import AssignmentMaterial from "./AssignmentMaterial";
import { useCourseContext } from "@/context/CourseContext";
import { deleteFileFromAssignment } from "../../../services/assignmentService";
import toast from "react-hot-toast";
import handleAxiosError from "@/utils/handleAxiosError";
import ConfirmDeleteModal from "@/components/layouts/ConfirmDeleteModal";

type AssignmentFileProps = {
  file: File;
  assignment: Assignment;
};

const AssignmentFile = ({ file, assignment }: AssignmentFileProps) => {
  const { course, role, fetchCourse } = useCourseContext();
  const { filename, contentType } = file;
  const [isViewing, setIsViewing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const FileIcon = contentTypeIcons[contentType] || DefaultFileIcon;

  const handleViewFile = async () => {
    setIsViewing(true);
  };

  const handleDeleteFile = async () => {
    if (!course) return;

    try {
      await deleteFileFromAssignment(course._id, assignment._id, file._id);
      toast.success(
        `File "${filename}" deleted successfully from ${assignment.title}`
      );
      fetchCourse(course._id);
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <>
      {isViewing && <FileView file={file} setIsViewing={setIsViewing} />}
      {confirming && (
        <ConfirmDeleteModal
          title="Delete File?"
          confirmText="Delete File"
          onConfirm={handleDeleteFile}
          closeModal={() => setConfirming(false)}
        >
          Are you sure you want to delete the file <span className="label-bold">{filename}</span> from the assignment{" "}
          <span className="label-bold">{assignment.title}</span>?
        </ConfirmDeleteModal>
      )}
      <AssignmentMaterial
        title={filename}
        Icon={FileIcon}
        handleClick={handleViewFile}
        handleDelete={role === "instructor" ? () => setConfirming(true) : undefined}
      />
    </>
  );
};

export default AssignmentFile;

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
