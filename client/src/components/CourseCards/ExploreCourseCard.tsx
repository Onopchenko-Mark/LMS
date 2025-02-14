import Image from "next/image";
import { History, FileChartColumn } from "lucide-react";
import IconButton from "../Buttons/IconButton";
import LinkButton from "../Buttons/LinkButton";
import DetailsRow from "./DetailsRow";

const ManageCoursePreview = () => {
  return (
    <div className="w-full overflow-hidden h-fit grid rounded-xl relative bg-white shadow-large">
      {/* ICONS */}
      <div className="flex flex-col gap-2 absolute top-4 right-4">
        <IconButton icon={"heart"} />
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
        <div className="flex w-full justify-between items-start gap-4">
          <div className="h-fit flex-col justify-start items-start flex gap-2">
            <h3 className="text-lms-purple-500">Course Title</h3>
            <div className="label-sm text-lms-black-200">
              Master TypeScript and backend WebDev with Deno. Learn the basics
              of ...
            </div>
          </div>
          <h3 className="text-lms-purple-500 font-semibold">$49</h3>
        </div>
        {/* INFO SECTION */}
        <div className="w-full flex justify-between items-end">
          <div className="flex flex-col gap-2 items-start">
            <DetailsRow text={"Advanced"} icon={"level"} highlightColor="red" />
            <DetailsRow text={"23 Lessons"} icon={"lessons"} />
            <DetailsRow text={"4 weeks"} icon={"duration"} />
          </div>
          {/* BUTTON SECTION */}
          <LinkButton text={"Enrol Now"} href={"/course"} />
        </div>
      </div>
    </div>
  );
};

export default ManageCoursePreview;
