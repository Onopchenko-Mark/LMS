"use client";
import NavElement from "@/components/layouts/Nav/NavElement";
import { CourseNavList } from "@/components/layouts/CourseShell";
import { useCourseContext } from "@/context/CourseContext";
import { INSTRUCTOR_COURSE_PAGES } from "./constants";
import { FileText as DocumentIcon } from "lucide-react";
import { canOpenManageTab } from "@/utils/courseRole";

const CourseNav = ({ selected }: { selected?: string }) => {
  const { course, role } = useCourseContext();
  // A draft course has no announcements yet (members: TAs can be added before publishing);
  // a TA sees only the tabs they may open
  const pages = Object.entries(INSTRUCTOR_COURSE_PAGES).filter(
    ([name]) => (course?.status !== "Draft" || name !== "announcements") && canOpenManageTab(role, name)
  );

  return (
    <CourseNavList>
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
    </CourseNavList>
  );
};

export default CourseNav;
