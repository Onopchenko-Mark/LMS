"use client";
import Module from "@/schema/module.types";
import { ChevronDown, ChevronUp } from "lucide-react";
import ModuleMaterial from "../material/ModuleMaterial";
import { useState } from "react";
import AddActivityButton from "../material/AddActivityButton";
import AddFileButton from "../material/AddFileButton";
import ModuleFile from "../material/ModuleFile";

type ModuleProps = {
  index: number;
  module: Module;
};

const CourseModule: React.FC<ModuleProps> = ({ index, module }) => {
  const { title, description, activities, files } = module;

  const [chevronDown, setChevronDown] = useState<boolean>(true);

  const toggleChevron = () => {
    setChevronDown(!chevronDown);
  };

  return (
    <div className="flex flex-col h-fit w-full gap-0 relative">
      {/* TOP SECTION */}
      <div className="w-full h-fit flex justify-between px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md">
        {/* TITLE */}
        <div className="flex gap-4 w-full justify-start items-center">
          <h3>{index}</h3>
          <h3>{title}</h3>
        </div>

        {
          /* TOGGLE */
          chevronDown ? (
            <ChevronDown
              color="var(--black-200)"
              size={28}
              onClick={toggleChevron}
            />
          ) : (
            <ChevronUp
              color="var(--black-200)"
              size={28}
              onClick={toggleChevron}
            />
          )
        }
      </div>

      {
        /* INFO SECTION */
        chevronDown ? (
          <div className="w-full flex flex-col gap-4 px-8 py-4  bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
            <div className="label-sm w-full">{description}</div>

            <div className="flex flex-col gap-4 w-full">
              {/* ACTIVITIES ARRAY */}
              <div className="label-sm text-lms-purple-500">Activities</div>
              <div className="flex gap-4 w-full flex-wrap items-center">
                {/* {activities.map((activity, index) => (
                  // <ModuleMaterial material={activity} key={index} />
                ))} */}
                <AddActivityButton />
              </div>

              {/* FILES ARRAY */}
              <div className="label-sm text-lms-purple-500">Files</div>
              <div className="flex gap-4 w-full flex-wrap items-center">
                {files.map((file, index) => (
                  <ModuleFile module={module} file={file} key={index} />
                ))}
                <AddFileButton module={module} />
              </div>
            </div>
          </div>
        ) : (
          <></>
        )
      }
    </div>
  );
};

export default CourseModule;
