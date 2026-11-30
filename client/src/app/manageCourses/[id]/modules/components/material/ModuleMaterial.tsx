"use click";
import { X as CloseIcon } from "lucide-react";
import { SVGProps } from "react";

type MaterialProps = {
  title: string;
  Icon: React.FC<SVGProps<SVGSVGElement>>;
  handleClick: () => void;
  handleDelete?: () => void; // no delete button when absent
};

// Material component for module materials
// Used in ModuleFile.tsx and ModuleActivity.tsx to standardize material display
const ModuleMaterial = ({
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

export default ModuleMaterial;
