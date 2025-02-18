import Image from "next/image";
import IconButton from "../Buttons/IconButton";
import LinkButton from "../Buttons/LinkButton";
import DetailsRow from "./DetailsRow";
import ProgressBar from "../ProgressBar";
import { Layers2 } from "lucide-react";

type ExploreCourseCardProps = {
  title: string;
  // imageSrc: string;
  description: string;
  lessonsComplete: number;
  lessons: number;
  notifications: number;
};

const ExploreCourseCard = ({
  title,
  description,
  notifications,
  lessons,
  lessonsComplete,
}: ExploreCourseCardProps) => {
  // Crops very long descriptions
  description =
    description.length >= 70 ? `${description.slice(0, 67)}...` : description;

  return (
    <div className="w-full overflow-hidden h-fit grid rounded-xl relative bg-white shadow-large">
      <div className="absolute top-4 right-4">
        <div className="relative">
          <IconButton icon={"bell"} />
          <div className="absolute -top-2 -right-2 rounded-full shadow-small h-6 aspect-square bg-[#CE3ED1] content-center ">
            <div className="text-center label-sm font-medium text-white">
              {notifications}
            </div>
          </div>
        </div>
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
        <div className="flex flex-col w-full items-start">
          <h3 className="text-lms-purple-500">{title}</h3>
          <div className="label-sm text-lms-black-200">{description}</div>
        </div>
        {/* INFO SECTION */}
        <div className="flex flex-col gap-2 w-full">
          <ProgressBar percentage={(lessonsComplete / lessons) * 100} />
          <div className="flex items-center gap-2">
            <Layers2 color="var(--purple-500)" />
            <div className="label-sm">
              <span className="text-lms-purple-500">{lessons}</span> /{" "}
              {lessonsComplete} Lessons Complete
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExploreCourseCard;
