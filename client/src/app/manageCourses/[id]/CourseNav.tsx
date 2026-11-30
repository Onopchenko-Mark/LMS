"use client";
import NavElement from "@/components/layouts/Nav/NavElement";
import { useCourseContext } from "@/context/CourseContext";
import { INSTRUCTOR_COURSE_PAGES } from "./constants";
import { FileText as DocumentIcon } from "lucide-react";

const CourseNav = ({ selected }: { selected?: string }) => {
  const { course, role } = useCourseContext();
  // A draft course has no announcements or members yet; a TA only grades
  const pages = Object.entries(INSTRUCTOR_COURSE_PAGES).filter(
    ([name]) =>
      (course?.status !== "Draft" || !["announcements", "members"].includes(name)) &&
      (role === "instructor" || ["assignments", "grades"].includes(name))
  );

  return (
    <div className="flex flex-col gap-6 items-start w-full">
      {pages.map(([name, info]) => (
        <NavElement
          key={name}
          label={info.label}
          Icon={info.Icon}
          active={selected === name}
          url={`/manageCourses/${course?._id}${info.url}`}
        />
      ))}
      <NavElement
        label={"Document"}
        Icon={DocumentIcon}
        active={false}
        url={`/textEditor/${course?._id}`}
      />
    </div>
  );
};

export default CourseNav;
