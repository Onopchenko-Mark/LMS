import { Course } from "@/schema/course";
import { FC } from "react";
import Image from "next/image";
import ExploreCourseCard from "./ExploreCourseCard";
import CurrentCourseCard from "./CurrentCourseCard";
import ManageCourseCard from "./ManageCourseCard";

type CardProps = {
  className?: string;
  course: Course;
  type: "explore" | "current" | "manage";
};

// This is a card wrapper component that displays a course preview image
const Card: FC<CardProps> = ({ course, type, className }) => {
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
          <ExploreCourseCard course={course} />
        ) : type === "current" ? (
          // <CurrentCourseCard course={course} />
          <div>Current Course Card</div>
        ) : (
          <ManageCourseCard course={course} />
        )}
      </div>
    </div>
  );
};

export default Card;
