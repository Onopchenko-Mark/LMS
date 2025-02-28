import Image from "next/image";
import IconButton from "../Buttons/IconButton";
import LinkButton from "../Buttons/LinkButton";
import DetailsRow from "./DetailsRow";
import CardPrerequisites from "./CardPrerequisites";

type ExploreCourseCardProps = {
  courseId: string;
  title: string;
  // imageSrc: string;
  description: string;
  prerequisites: string[];
  price: number;
  level?: string;
  lessons: number;
  duration: string;
  className?: string;
};

const ExploreCourseCard = ({
  courseId,
  title,
  description,
  prerequisites,
  price,
  level,
  lessons,
  duration,
  className,
}: ExploreCourseCardProps) => {
  // Crops very long descriptions
  description =
    description.length >= 70 ? `${description.slice(0, 67)}...` : description;

  return (
    <div
      className={`${className} w-full overflow-hidden h-fit grid rounded-xl relative bg-white shadow-large`}
    >
      {/* PREREQUISITE ICONS */}
      <CardPrerequisites prerequisites={prerequisites} />

      {/* HEART ICON */}
      <IconButton icon={"heart"} className="absolute top-4 right-4" />
      {/* IMAGE */}
      <Image
        src={"/sampleImg.png"}
        alt={"Course Preview Image"}
        className="w-full h-full"
        width={500}
        height={500}
      />

      {/* BOTTOM SECTION */}
      <div className="w-full h-fit flex-col justify-start items-start gap-6 flex px-8 py-6">
        {/* TITLE SECTION */}
        <div className="flex w-full justify-between items-start gap-4">
          <div className="h-fit flex-col justify-start items-start flex gap-2">
            <h3 className="text-lms-purple-500 text-wrap break-words whitespace-normal break-all">
              {title}
            </h3>
            <div className="label-sm text-lms-black-200 text-wrap break-words whitespace-normal break-all">
              {description}
            </div>
          </div>
          <h3 className="text-lms-purple-500 font-semibold">${price}</h3>
        </div>
        {/* INFO SECTION */}
        <div className="w-full flex justify-between items-end">
          <div className="flex flex-col gap-2 items-start">
            {level && (
              <DetailsRow text={level} icon={"level"} highlightColor="red" />
            )}
            <DetailsRow
              text={`${lessons} Lesson${lessons > 1 ? "s" : ""}`}
              icon={"lessons"}
            />
            <DetailsRow text={duration} icon={"duration"} />
          </div>
          {/* BUTTON SECTION */}
          <LinkButton text={"Enrol Now"} href={`/course/${courseId}`} />
        </div>
      </div>
    </div>
  );
};

export default ExploreCourseCard;
