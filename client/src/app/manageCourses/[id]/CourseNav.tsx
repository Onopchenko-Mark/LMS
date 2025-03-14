"use client";
import NavElement, { NavElementProps } from "@/components/NavElement";
import {
  BookText as ModulesIcon,
  Bird as AnnouncementsIcon,
  ClipboardList as AssignmentIcon,
  PersonStanding as MemberIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useCourseContext } from "@/contexts/CourseContext";

const CoursePages: Record<string, NavElementProps> = {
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
  const [selected, setSelected] = useState<keyof typeof CoursePages>("modules");
  const { course } = useCourseContext();
  const [filteredCoursePages, setFilteredCoursePages] =
    useState<Record<string, NavElementProps>>(CoursePages);

  useEffect(() => {
    if (!course) return;

    // Deletes classwork and announcements when the course is in draft status
    if (course.status === "Draft") {
      setFilteredCoursePages(
        Object.fromEntries(
          Object.entries(CoursePages).filter(
            ([key]) => key !== "announcements" && key !== "members"
          )
        )
      );
    }
  }, [course]);

  return (
    <>
      <div className="flex flex-col gap-6 items-start w-full">
        {Object.entries(filteredCoursePages).map(([name, info], index) => (
          <NavElement
            key={index}
            label={info.label}
            Icon={info.Icon}
            active={selected === name}
            url={`/manageCourses/${course?._id}/${info.url}`}
            onClick={() => setSelected(name as keyof typeof CoursePages)}
          />
        ))}
      </div>
    </>
  );
};

export default CourseNav;
