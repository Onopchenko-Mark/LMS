"use click";

import { SVGProps } from "react";
import { X as CloseIcon } from "lucide-react";

type MaterialProps = {
  title: string;
  Icon: React.FC<SVGProps<SVGSVGElement>>;
  handleClick: () => void;
  handleDelete?: () => void; // no remove button without it
};

const AssignmentMaterial = ({
  title,
  Icon,
  handleClick,
  handleDelete,
}: MaterialProps) => {
  return (
    <div
      className="flex gap-4 relative items-center px-3 py-2 rounded-md bg-white/10 outline outline-2 outline-white/50 cursor-pointer inset-shadow shadow-small button-hover-effect"
      onClick={handleClick}
    >
      {handleDelete && (
        <div className="absolute -top-2 -right-2 rounded-full w-4 h-4 bg-lms-purple-500">
          <CloseIcon
            color="white"
            size={16}
            onClick={(e) => {
              e.stopPropagation();
              handleDelete();
            }}
          />
        </div>
      )}
      <Icon color="var(--purple-600)" />
      <div className="label-sm text-lms-purple-600">{title}</div>
    </div>
  );
};

export default AssignmentMaterial;
