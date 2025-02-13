"use client";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { MouseEvent } from "react";

type LinkButtonProps = {
  className?: string;
  text: string;
  href: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

const LinkButton = ({
  className = "",
  text,
  href,
  onClick,
}: LinkButtonProps) => {
  return (
    <Link
      href={href}
      className={`flex h-fit shadow-small w-fit py-3 rounded-lg items-center justify-between gap-3 pl-8 pr-4 border-none bg-lms-black-600
    ${className}`}
      onClick={onClick}
    >
      <div className="label text-lms-white">{text}</div>
      <ArrowUpRight color="white" />
    </Link>
  );
};

export default LinkButton;
