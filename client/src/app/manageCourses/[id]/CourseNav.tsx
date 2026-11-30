"use client";
import NavElement from "@/components/layouts/Nav/NavElement";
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
    <div className="flex gap-3 w-full overflow-x-auto pb-2 max-lg:[&>*]:shrink-0 max-lg:[&>*]:w-auto lg:flex-col lg:gap-6 lg:items-start lg:pb-0">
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
