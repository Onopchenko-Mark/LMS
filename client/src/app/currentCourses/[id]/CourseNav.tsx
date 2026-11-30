import NavElement from "@/components/layouts/Nav/NavElement";
import { CoursePages } from "./constants";
import { useCourseContext } from "@/context/CourseContext";
import { FileText as DocumentIcon } from "lucide-react";

const CourseNav = ({ selected }: { selected?: string }) => {
  const { course } = useCourseContext();

  return (
    <div className="flex flex-col gap-6 items-start w-full">
      {Object.entries(CoursePages).map(([name, info]) => (
        <NavElement
          key={name}
          label={info.label}
          Icon={info.Icon}
          active={selected === name}
          url={`/currentCourses/${course?._id}${info.url}`}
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
