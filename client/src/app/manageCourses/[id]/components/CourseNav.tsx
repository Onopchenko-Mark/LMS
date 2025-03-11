"use client";
import NavElement, { NavElementProps } from "@/components/NavElement";
import {
  BookText as ModulesIcon,
  Bird as AnnouncementsIcon,
  ClipboardList as AssignmentIcon,
} from "lucide-react";
import { useState } from "react";

const NavElements: Record<string, NavElementProps> = {
  modules: {
    label: "Modules",
    Icon: ModulesIcon,
    active: false,
    url: "/",
  },
  announcements: {
    label: "Announcements",
    Icon: AnnouncementsIcon,
    active: false,
    url: "/announcements",
  },
  classwork: {
    label: "Classwork",
    Icon: AssignmentIcon,
    active: false,
    url: "/assignments",
  },
} as const;

type CourseNavProps = {
  id: string;
};

const CourseNav: React.FC<CourseNavProps> = ({ id }) => {
  const [selected, setSelected] = useState<keyof typeof NavElements>("modules");

  return (
    <div className="flex flex-col gap-6 items-start w-full">
      {Object.entries(NavElements).map(([name, info], index) => (
        <NavElement
          key={index}
          label={info.label}
          Icon={info.Icon}
          active={selected === name}
          url={`/manageCourses/${id}/${info.url}`}
          onClick={() => setSelected(name as keyof typeof NavElements)}
        />
      ))}
    </div>
  );
};

export default CourseNav;
