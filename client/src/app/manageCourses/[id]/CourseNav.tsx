"use client";
import NavElement, {
  NavElementProps,
} from "@/components/layouts/Nav/NavElement";
import { useEffect, useState } from "react";
import { useCourseContext } from "@/app/manageCourses/CourseContext";
import { INSTRUCTOR_COURSE_PAGES } from "./constants";
import { FileText as DocumentIcon } from "lucide-react";

type CourseNavProps = {
  selected: keyof typeof INSTRUCTOR_COURSE_PAGES;
  setSelected: (page: keyof typeof INSTRUCTOR_COURSE_PAGES) => void;
};

const CourseNav: React.FC<CourseNavProps> = ({ selected, setSelected }) => {
  const { course } = useCourseContext();
  const [filteredCoursePages, setFilteredCoursePages] = useState<
    Record<string, NavElementProps>
  >(INSTRUCTOR_COURSE_PAGES);

  useEffect(() => {
    if (!course) return;

    // Deletes announcements and members when the course is in draft status
    if (course.status === "Draft") {
      setFilteredCoursePages(
        Object.fromEntries(
          Object.entries(INSTRUCTOR_COURSE_PAGES).filter(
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
            onClick={() =>
              setSelected(name as keyof typeof INSTRUCTOR_COURSE_PAGES)
            }
          />
        ))}
        {/* COURSE DOCUMENT */}
        <NavElement
          // key={index}
          label={"Document"}
          Icon={DocumentIcon}
          active={selected === "Document"}
          url={`/textEditor/${course?._id}`}
          onClick={() =>
            setSelected("Document" as keyof typeof INSTRUCTOR_COURSE_PAGES)
          }
        />
      </div>
    </>
  );
};

export default CourseNav;
