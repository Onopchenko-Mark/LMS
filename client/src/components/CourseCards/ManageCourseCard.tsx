import Image from "next/image";
import { History } from "lucide-react";
import IconButton from "../Buttons/IconButton";
import LinkButton from "../Buttons/LinkButton";
import DetailsRow from "./DetailsRow";

type ManageCourseCardProps = {
  courseId: string;
  title: string;
  // imageSrc: string;
  status: "Draft" | "Published" | "Archived";
  students: number;
  rating?: number;
  reviews?: number;
  price: number;
  level?: "Beginner" | "Intermediate" | "Advanced";
  lessons: number;
  duration: string;
  updatedDate: string;
};

const ManageCourseCard = ({
  courseId,
  title,
  status,
  students,
  rating,
  reviews,
  price,
  level,
  lessons,
  duration,
  updatedDate,
}: ManageCourseCardProps) => {
  return (
    <div className="w-full overflow-hidden h-fit grid rounded-xl relative bg-white shadow-large">
      {/* HEART ICON */}
      <div className="flex flex-col gap-2 items-center absolute top-4 right-4">
        <IconButton icon={"edit"} />
        <IconButton icon={"eye"} />
        <IconButton icon={"archive"} />
      </div>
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
        <div className="h-fit flex-col justify-start items-start flex">
          <h3 className="text-lms-black-600">{title}</h3>
          {rating ? (
            <div className="label-bold ">
              {rating}/5 <span className="label-sm">({reviews} reviews)</span>
            </div>
          ) : (
            <div className="label-bold text-lms-black-100"> No Reviews</div>
          )}
        </div>
        {/* INFO SECTION */}
        <div className="grid grid-cols-2 w-full h-fit gap-2 place-content-center">
          <DetailsRow
            text={status}
            icon="status"
            highlightColor={
              status === "Published"
                ? "green"
                : status === "Draft"
                ? "yellow"
                : "red"
            }
          />

          {level && <DetailsRow text={level} icon="level" />}
          {/* <DetailsRow
            text={`${lessons} Lesson${lessons > 1 ? "s" : ""}`}
            icon={"lessons"}
          /> */}
          <DetailsRow text={`${students} students`} icon="students" />
          <DetailsRow text={`${lessons} lessons`} icon="lessons" />
          <DetailsRow text={`$${price}`} icon="price" />
          <DetailsRow text={duration} icon="duration" />
        </div>
        {/* BUTTON SECTION */}
        <div className="flex justify-between items-center w-full ">
          <div className="flex h-fit gap-2 items-center">
            <History color="var(--black-100)" />
            <div className="label-sm">
              Updated: <br />
              {updatedDate}
            </div>
          </div>
          <LinkButton text={"Enter"} href={`/course/${courseId}`} />
        </div>
      </div>
    </div>
  );
};

export default ManageCourseCard;
