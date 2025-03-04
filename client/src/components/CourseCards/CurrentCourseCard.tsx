import IconButton from "../Buttons/IconButton";
import { Layers2 } from "lucide-react";
import { CommonCardProps } from "./Card";
import Button from "../Buttons/Button";

const CurrentCourseCard = ({ course, onClick }: CommonCardProps) => {
  // Crops very long descriptions
  const { title, description } = course;

  // TODO: lessons, lessonsComplete, notifications

  const croppedDescription =
    description.length >= 70 ? `${description.slice(0, 67)}...` : description;

  return (
    <>
      <div className="absolute top-4 right-4">
        <div className="relative">
          <IconButton icon={"bell"} />
          <div className="absolute -top-2 -right-2 rounded-full shadow-small h-6 aspect-square bg-[#CE3ED1] content-center ">
            <div className="text-center label-sm font-medium text-white">
              {/* {notifications} */}
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION */}
      <div className="flex w-full justify-between items-start gap-4">
        {/* TITLE SECTION */}
        <div className="flex flex-col w-full items-start">
          <div className="h-fit flex-col justify-start items-start flex gap-2">
            <h3 className="text-lms-purple-500 text-wrap break-words whitespace-normal break-all">
              {title}
            </h3>
            <div className="label-sm text-lms-black-200 text-wrap break-words whitespace-normal break-all">
              {croppedDescription}
            </div>
          </div>
        </div>
      </div>

      {/* INFO SECTION */}
      <div className="w-full flex justify-between">
        {/* <ProgressBar percentage={(lessonsComplete / lessons) * 100} /> */}
        <div className="flex flex-col gap-2">
          <Layers2 color="var(--purple-500)" />
          <div className="label-sm">
            {/* <span className="text-lms-purple-500">{lessons}</span> /{" "} */}
            {/* {lessonsComplete} Lessons Complete */}
          </div>
        </div>
      </div>

      {/* BUTTON SECTION */}
      <Button
        text={"Go to Class"}
        onClick={onClick}
        appearanceType={"normal"}
      />
    </>
  );
};

export default CurrentCourseCard;
