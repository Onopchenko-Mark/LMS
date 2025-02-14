import Image from "next/image";
import { Course } from "@/schema/Course";

type CourseCardProps = {
  course: Course;
  onClick: () => void;
};

const CourseCard = ({ course, onClick }: CourseCardProps) => {
  return (
    <div
      className="w-[18.5vw] h-[30.2vh] bg-white shadow-[0px_0px_32px_4px_rgba(104,112,192,0.25)] rounded-2xl overflow-hidden flex flex-col items-center"
      onClick={onClick}
    >
      <div className="relative w-full h-[18vh]">
        <Image
          src={"https://placehold.co/320x186.svg"}
          alt={"course image"}
          fill
          objectFit="cover"
        />
      </div>

      <div className="w-[18.5vw] h-[12vh] flex flex-col gap-1 item-center justify-center pl-4 pr-4 pt-2 pb-2">
        <h3 className="text-[#6870c0] text-3xl font-medium font-['Inter'] text-left">
          {course.name}
        </h3>
        <p className="text-[#8c92a7] text-sm font-light font-['Inter'] text-left">
          {course.description}
        </p>
        <p className="text-[#6870c0] text-sm font-light font-['Inter'] text-left">{`Lessons Complete: {"N/A"}`}</p>
      </div>
    </div>
  );
};

export default CourseCard;
