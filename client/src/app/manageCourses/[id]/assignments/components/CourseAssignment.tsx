"use client";

import Assignment from "@/schema/assignment.types";
import { ChevronDown, ChevronUp, Undo2 as Undo } from "lucide-react";
import { useState } from "react";
import AssignmentFile from "./AssignmentFile";
import AddFileButton from "./AddFileButton";

type AssignmentProps = {
  index: number;
  assignment: Assignment;
};

const CourseAssignment = ({ index, assignment }: AssignmentProps) => {
  const { title, description, total, weight, dueDate, files } = assignment;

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
          chevronDown ? (
            <div className="w-full flex flex-col gap-4 px-8 py-4  bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
              {/* Description */}
              {description && (
                <div className="flex flex-col gap-1 w-full">
                  <div className="label-sm text-lms-purple-500">
                    Description
                  </div>
                  <div className="label-sm w-full">{description}</div>
                </div>
              )}

              {/* Total */}
              <div className="flex gap-3 w-full">
                <div className="label-sm text-lms-purple-500">Total</div>
                <div className="label-sm w-full">{total}</div>
              </div>

              {/* Weight */}
              <div className="flex gap-3 w-full">
                <div className="label-sm text-lms-purple-500">Weight</div>
                <div className="label-sm w-full">{weight}</div>
              </div>

              {/* Due Date */}
              <div className="flex flex-col gap-1 w-full">
                <div className="label-sm text-lms-purple-500">Due Date</div>
                <div className="label-sm w-full">
                  {dueDate ? dueDate : "N/A"}
                </div>
              </div>

              {/* FILES ARRAY */}
              <div className="label-sm text-lms-purple-500">Files</div>
              <div className="flex gap-4 w-full flex-wrap items-center">
                {files?.map((file, index) => (
                  <AssignmentFile
                    file={file}
                    key={index}
                    assignment={assignment}
                  />
                ))}
                <AddFileButton assignment={assignment} />
              </div>
            </div>
          ) : (
            <></>
          )
        }
      </div>
    </>
  );
};

export default CourseAssignment;
