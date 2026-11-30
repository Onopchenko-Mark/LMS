"use client";

import { useRouter } from "next/navigation";

export type NavElementProps = {
  Icon: React.FC<React.SVGProps<SVGSVGElement>>;
  label: string;
  active: boolean;
  url: string;
  onClick?: () => void;
};

// Navigation element used by the main website navigation as well as
// the course navigation
const NavElement = ({ Icon, label, active, url, onClick }: NavElementProps) => {
  const router = useRouter();

  return (
    <div
      className={`relative h-fit w-full min-w-[16vw] px-4 py-3 bg-white/70 rounded-lg shadow-md backdrop-blur-md border-2 border-white/50 justify-start items-center gap-4 inline-flex cursor-pointer inner-shadow-md hover-effect ${
        active ? "shadow-lg" : ""
      }`}
      onClick={() => {
        onClick?.();
        router.push(url);
      }}
    >
      <Icon color="var(--purple-600)" />
      <div
        className={
          active ? "label-bold text-lms-black-400" : "label text-lms-black-200"
        }
      >
        {label}
      </div>
    </div>
  );
};

export default NavElement;
