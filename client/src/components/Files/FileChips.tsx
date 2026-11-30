import { X as RemoveIcon } from "lucide-react";
import File from "@/schema/file.types";
import getFileIcon from "@/utils/getFileIcon";

type FileChipsProps = {
  files: File[];
  onView: (file: File) => void;
  onRemove?: (file: File) => void;
};

// One button per file that opens it; with onRemove, each file also gets a remove button.
const FileChips = ({ files, onView, onRemove }: FileChipsProps) => (
  <div className="flex gap-4 w-full flex-wrap items-center">
    {files.map((file) => {
      const Icon = getFileIcon(file.contentType);
      return (
        <div key={file._id} className="flex items-center gap-3 px-3 py-2 rounded-md bg-white/10 outline outline-2 outline-white/50 shadow-small">
          <button type="button" onClick={() => onView(file)} className="flex gap-3 items-center label-sm text-lms-purple-600 button-hover-effect">
            <Icon color="var(--purple-600)" />
            {file.filename}
          </button>
          {onRemove && (
            <button type="button" aria-label={`Remove ${file.filename}`} onClick={() => onRemove(file)}>
              <RemoveIcon size={18} color="var(--purple-600)" />
            </button>
          )}
        </div>
      );
    })}
  </div>
);

export default FileChips;
