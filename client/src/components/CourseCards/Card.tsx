import { Course } from "@/schema/course.types";
import { FC } from "react";
import CourseCover from "./CourseCover";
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

// A course card: the course's cover above the part that depends on the list it is in.
// It fills its grid cell, so the cards in a row are as tall as the tallest; each kind puts its
// last row (mt-auto) on the bottom edge.
const Card: FC<MasterCardProps> = ({
  course,
  type,
  className,
  onClick,
  onDelete,
}) => {
  return (
    <div
      className={`${className} w-full h-full overflow-hidden flex flex-col rounded-xl relative bg-white shadow-large`}
    >
      <CourseCover title={course.title} image={course.image} />

      {/* BOTTOM SECTION */}
      <div className="w-full flex-1 flex-col justify-start items-start gap-6 flex px-8 py-6">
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
