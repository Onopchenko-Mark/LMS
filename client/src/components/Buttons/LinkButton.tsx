"use client";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { MouseEvent } from "react";

type LinkButtonProps = {
  className?: string;
  text: string;
  href: string;
  disabled?: boolean; // shown dimmed, ignores clicks and Enter
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

const LinkButton = ({
  className = "",
  text,
  href,
  disabled = false,
  onClick,
}: LinkButtonProps) => {
  return (
    <Link
      href={href}
      aria-disabled={disabled || undefined}
      className={`flex h-fit shadow-small w-fit py-3 rounded-lg items-center justify-between gap-3 pl-8 pr-4 border-none bg-lms-black-600
    ${disabled ? "opacity-50 pointer-events-none" : ""} ${className}`}
      onClick={(event) => {
        if (disabled) return event.preventDefault();
        onClick?.(event);
      }}
    >
      <div className="label text-lms-white">{text}</div>
      <ArrowUpRight color="white" />
    </Link>
  );
};

export default LinkButton;
