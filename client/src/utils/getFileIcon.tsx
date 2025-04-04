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

import { FC, SVGProps } from "react";

// Icons for different file types
const contentTypeIcons: Record<string, FC<SVGProps<SVGSVGElement>>> = {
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

// Return the appropriate icon based on content type
export default function getFileIcon(
  contentType: string
): FC<SVGProps<SVGSVGElement>> {
  return contentTypeIcons[contentType] || DefaultFileIcon;
}
