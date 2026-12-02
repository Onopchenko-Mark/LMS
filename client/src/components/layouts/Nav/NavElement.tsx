"use client";

import Link from "next/link";

export type NavElementProps = {
  Icon: React.FC<React.SVGProps<SVGSVGElement>>;
  label: string;
  active: boolean;
  url: string;
};

// One course tab. Every tab is the same height and never wraps its label;
// only the active one sits on a white surface.
const NavElement = ({ Icon, label, active, url }: NavElementProps) => (
  <Link
    href={url}
    aria-current={active ? "page" : undefined}
    className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lms-purple-500 ${
      active
        ? "bg-white font-semibold text-lms-black-600 shadow-small"
        : "font-medium text-lms-black-200 hover:bg-white/70 hover:text-lms-black-600"
    }`}
  >
    <Icon color={active ? "var(--purple-600)" : "currentColor"} className="shrink-0" width={18} height={18} />
    <span className="truncate">{label}</span>
  </Link>
);

export default NavElement;
