import { Course } from "@/schema/course.types";
import { FC } from "react";
import Image from "next/image";
import ExploreCourseCard from "./ExploreCourseCard";
import CurrentCourseCard from "./CurrentCourseCard";
import ManageCourseCard from "./ManageCourseCard";

export interface CommonCardProps {
  course: Course;
  onClick?: () => void;
  onDelete?: () => void;
}

interface MasterCardProps extends CommonCardProps {
  className?: string;
  type: "explore" | "current" | "manage";
}

// This is a card wrapper component that displays a course preview image
const Card: FC<MasterCardProps> = ({
  course,
  type,
  className,
  onClick,
  onDelete,
}) => {
  return (
    <div
      className={`${className} w-full overflow-hidden h-fit grid rounded-xl relative bg-white shadow-large`}
    >
      <Image
        // TODO: get image from course object
        src={"/sampleImg.png"}
        alt={"Course Preview Image"}
        className="w-full h-full"
        width={500}
        height={500}
      />

      {/* BOTTOM SECTION */}
      <div className="w-full h-fit flex-col justify-start items-start gap-6 flex px-8 py-6">
        {type === "explore" ? (
          <ExploreCourseCard course={course} onClick={onClick} />
        ) : type === "current" ? (
          <CurrentCourseCard course={course} onClick={onClick} />
        ) : (
          <ManageCourseCard
            course={course}
            onClick={onClick}
            onDelete={onDelete}
          />
        )}
      </div>
    </div>
  );
};

export default Card;
