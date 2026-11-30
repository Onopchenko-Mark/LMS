"use client";
import {
  Heart,
  Pencil,
  X,
  Eye,
  Archive,
  Settings,
  Bell,
  Check,
  Undo2 as Undo,
  Trash2 as Trash,
  LogOut,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { FC, SVGProps } from "react";

type IconType =
  | "heart"
  | "edit"
  | "close"
  | "eye"
  | "archive"
  | "settings"
  | "bell"
  | "check"
  | "undo"
  | "trash"
  | "exit"
  | "up"
  | "down";

const iconMap: Record<IconType, FC<SVGProps<SVGSVGElement>>> = {
  heart: Heart,
  edit: Pencil,
  close: X,
  eye: Eye,
  archive: Archive,
  settings: Settings,
  bell: Bell,
  check: Check,
  undo: Undo,
  trash: Trash,
  exit: LogOut,
  up: ArrowUp,
  down: ArrowDown,
};

type IconButtonProps = {
  icon: IconType;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string; // Accessibility support
  disabled?: boolean;
};

const IconButton: React.FC<IconButtonProps> = ({
  icon,
  onClick,
  className = "",
  ariaLabel,
  disabled,
}) => {
  const Icon = iconMap[icon];

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`h-fit w-fit p-1.5 bg-white/60 rounded shadow-medium border border-white/50 backdrop-blur-lg flex justify-center items-center transition hover:bg-white/80 active:scale-95 button-hover-effect disabled:opacity-40 disabled:pointer-events-none ${className}`}
      aria-label={ariaLabel || icon}
    >
      <Icon color="var(--purple-600)" />
    </button>
  );
};

export default IconButton;
