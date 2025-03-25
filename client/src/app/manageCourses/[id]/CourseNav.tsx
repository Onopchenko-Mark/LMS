"use client";
import NavElement, {
  NavElementProps,
} from "@/components/layouts/Nav/NavElement";
import { useEffect, useState } from "react";
import { useCourseContext } from "@/app/manageCourses/CourseContext";
import { CoursePages } from "./constants";
import { FileText as DocumentIcon } from "lucide-react";

type CourseNavProps = {
  selected: keyof typeof CoursePages;
  setSelected: (page: keyof typeof CoursePages) => void;
};

const CourseNav: React.FC<CourseNavProps> = ({ selected, setSelected }) => {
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
        <NavElement
          // key={index}
          label={"Document"}
          Icon={DocumentIcon}
          active={selected === "Document"}
          url={`/currentCourses/${course?._id}/TextEditor`}
          onClick={() => setSelected("Document" as keyof typeof CoursePages)}
        />
      </div>
    </>
  );
};

export default CourseNav;
