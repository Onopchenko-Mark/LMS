"use client";
import { ChartBarBig, Book, Compass } from "lucide-react";
import { Dispatch, SetStateAction } from "react";
import { NavMenus } from "./Navigation";

type NavElementProps = {
  icon: NavMenus;
  label: string;
  selected: NavMenus;
  setSelected: Dispatch<SetStateAction<NavMenus>>;
};

const iconMap: Record<NavMenus, React.FC<React.SVGProps<SVGSVGElement>>> = {
  in: Book,
  manage: ChartBarBig,
  explore: Compass,
};

// TODO: Add link to a page for each NavElement
const NavElement = ({
  icon,
  label,
  selected,
  setSelected,
}: NavElementProps) => {
  const Icon = iconMap[icon];
  console.log(iconMap[icon], icon);
  const active = selected === icon;

  return (
    <div
      className={`h-fit w-full px-4 py-3 bg-white/10 rounded-lg shadow-md inset-shadow-[0px_0px_32px_0px_rgba(255,255,255,0.25)] border-2 border-white/50 justify-start items-center gap-4 inline-flex cursor-pointer ${
        active ? "shadow-lg" : ""
      }`}
      onClick={() => setSelected(icon)}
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
