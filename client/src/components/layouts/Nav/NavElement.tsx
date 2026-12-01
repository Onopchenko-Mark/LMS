"use client";

import Link from "next/link";

export type NavElementProps = {
  Icon: React.FC<React.SVGProps<SVGSVGElement>>;
  label: string;
  active: boolean;
  url: string;
  onClick?: () => void;
  className?: string;
};

// Navigation element used by the main website navigation as well as
// the course navigation. Every element is the same height and never wraps its label.
const NavElement = ({ Icon, label, active, url, onClick, className = "" }: NavElementProps) => (
  <Link
    href={url}
    onClick={onClick}
    aria-current={active ? "page" : undefined}
    className={`relative flex h-12 w-full items-center gap-3 rounded-lg border-2 px-4 backdrop-blur-md inner-shadow-md transition-shadow focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lms-purple-500 ${
      active ? "border-lms-purple-500/40 bg-white shadow-medium" : "border-white/50 bg-white/70 shadow-small hover:shadow-medium"
    } ${className}`}
  >
    <Icon color="var(--purple-600)" className="shrink-0" width={20} height={20} />
    <span className={`truncate ${active ? "label-bold text-lms-black-400" : "label text-lms-black-200"}`}>{label}</span>
  </Link>
);

export default NavElement;
