import NavElement from "@/components/layouts/Nav/NavElement";
import { CoursePages } from "./constants";
import { useCourseContext } from "@/context/CourseContext";
import { FileText as DocumentIcon } from "lucide-react";

type CourseNavProps = {
  selected: keyof typeof CoursePages;
  setSelected: (page: keyof typeof CoursePages) => void;
};

const CourseNav = ({ selected, setSelected }: CourseNavProps) => {
  const { course } = useCourseContext();

  return (
    <>
      <div className="flex flex-col gap-6 items-start w-full">
        {Object.entries(CoursePages).map(([name, info], index) => (
          <NavElement
            key={index}
            label={info.label}
            Icon={info.Icon}
            active={selected === name}
            url={`/currentCourses/${course?._id}/${info.url}`}
            onClick={() => setSelected(name as keyof typeof CoursePages)}
          />
        ))}
        <NavElement
          // key={index}
          label={"Document"}
          Icon={DocumentIcon}
          active={selected === "Document"}
          url={`/textEditor/${course?._id}`}
          onClick={() => setSelected("Document" as keyof typeof CoursePages)}
        />
      </div>
    </>
  );
};

export default CourseNav;
