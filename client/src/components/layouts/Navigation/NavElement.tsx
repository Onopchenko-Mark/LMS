"use client";
import { ChartBarBig, Book, Compass } from "lucide-react";
import { Dispatch, SetStateAction } from "react";
import { NavMenus } from "./Navigation";
import { useRouter } from "next/navigation";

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

const linkMap: Record<NavMenus, string> = {
  in: "/currentCourses",
  manage: "/manageCourses",
  explore: "/exploreCourses",
};

const NavElement = ({
  icon,
  label,
  selected,
  setSelected,
}: NavElementProps) => {
  const router = useRouter();

  const Icon = iconMap[icon];
  const link = linkMap[icon];
  const active = selected === icon;

  return (
    <div
      className={`relative h-fit w-full px-4 py-3 bg-white/10 rounded-lg shadow-md inset-shadow-[0px_0px_32px_0px_rgba(255,255,255,0.25)] backdrop-blur-md border-2 border-white/50 justify-start items-center gap-4 inline-flex cursor-pointer before:z-10 before:content-[''] before:absolute before:inset-0 before:shadow-[inner_0px_0px_32px_rgba(255,255,255,0.9)] ${
        active ? "shadow-lg" : ""
      }`}
      onClick={() => {
        setSelected(icon);
        router.push(link);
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
