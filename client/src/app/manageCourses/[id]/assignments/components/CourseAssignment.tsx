"use client";

import Assignment from "@/schema/assignment.types";
import { ChevronDown, ChevronUp, Undo2 as Undo } from "lucide-react";
import { useState } from "react";

type AssignmentProps = {
  index: number;
  assignment: Assignment;
};

const CourseAssignment = ({ index, assignment }: AssignmentProps) => {
  const { title, description } = assignment;

  // const [editMode, setEditMode] = useState<boolean>(false);
  // const [editTitle, setEditTitle] = useState<string>(title);
  // const [editDescription, setEditDescription] = useState<string>(description);

  const [chevronDown, setChevronDown] = useState<boolean>(true);
  const toggleChevron = () => {
    setChevronDown(!chevronDown);
  };

  return (
    <>
      <div className="flex flex-col h-fit w-full gap-0 relative">
        {/* TOP SECTION */}
        <div className="w-full h-fit flex justify-between gap-4 px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md">
          {/* TITLE */}
          <div className="flex gap-8 w-full justify-start items-center">
            <h3>{index}</h3>
            <h3>{title}</h3>
          </div>

          <div className="flex gap-4 items-center ">
            {
              /* TOGGLE MODULE EXPANDED/COLLAPSED*/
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
        </div>

        {
          /* INFO SECTION */
          // chevronDown ? (
          //   <div className="w-full flex flex-col gap-4 px-8 py-4  bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
          //     <div className="label-sm w-full">{description}</div>
          //     <div className="flex flex-col gap-4 w-full">
          //       {/* ACTIVITIES ARRAY */}
          //       <div className="label-sm text-lms-purple-500">Activities</div>
          //       <div className="flex gap-4 w-full flex-wrap items-center">
          //         {/* {activities.map((activity, index) => (
          //         // <ModuleMaterial material={activity} key={index} />
          //       ))} */}
          //         <CreateAssignmentButton />
          //       </div>
          //       {/* FILES ARRAY */}
          //       {/* <div className="label-sm text-lms-purple-500">Files</div>
          //       <div className="flex gap-4 w-full flex-wrap items-center">
          //         {Array.isArray(files) ? (
          //           files.map((file, index) => (
          //             <AssignmentFile module={module} file={file} key={index} />
          //           ))
          //         ) : (
          //           <></>
          //         )}
          //         <AddFileButton module={module} />
          //       </div> */}
          //     </div>
          //   </div>
          // ) : (
          //   <></>
          // )
        }
      </div>
    </>
  );
};

export default CourseAssignment;
