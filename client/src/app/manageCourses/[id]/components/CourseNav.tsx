"use client";
import NavElement, { NavElementProps } from "@/components/NavElement";
import {
  BookText as ModulesIcon,
  Bird as AnnouncementsIcon,
  ClipboardList as AssignmentIcon,
  PersonStanding as MemberIcon,
} from "lucide-react";
import { useState } from "react";
import useFetchCourse from "@/hooks/useFetchCourse";
import { Course } from "@/schema/course.types";
import { useCourseContext } from "@/contexts/CourseContext";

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
    url: "/",
  },
  classwork: {
    label: "Classwork",
    Icon: AssignmentIcon,
    active: false,
    url: "/",
  },
  members: {
    label: "Members",
    Icon: MemberIcon,
    active: false,
    url: "/",
  },
} as const;

type CourseNavProps = {};

const CourseNav: React.FC<CourseNavProps> = () => {
  const [selected, setSelected] = useState<keyof typeof NavElements>("modules");
  const { course } = useCourseContext();
  return (
    <>
      <div className="flex flex-col gap-6 items-start w-full">
        {Object.entries(NavElements).map(([name, info], index) => (
          <NavElement
            key={index}
            label={info.label}
            Icon={info.Icon}
            active={selected === name}
            url={`/manageCourses/${course?._id}/${info.url}`}
            onClick={() => setSelected(name as keyof typeof NavElements)}
          />
        ))}
      </div>
    </>
  );
};

export default CourseNav;
