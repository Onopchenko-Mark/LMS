"use client";

import Assignment from "@/schema/assignment.types";
import { ChevronDown, ChevronUp, Undo2 as Undo } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import AssignmentFile from "./AssignmentFile";
import AddFileButton from "./AddFileButton";
import Input from "@/components/Inputs/Input";
import { useCourseContext } from "@/context/CourseContext";
import api from "@/utils/axiosInstance";
import toast from "react-hot-toast";
import handleAxiosError from "@/utils/handleAxiosError";
import IconButton from "@/components/Buttons/IconButton";
import Modal from "@/components/layouts/Modal";
import Button from "@/components/Buttons/Button";
import { dueLabel, toDueIso, toLocalInput } from "@/utils/dueDate";
import { plural } from "@/utils/quiz";

type AssignmentProps = {
  index: number;
  assignment: Assignment;
};

const CourseAssignment = ({ index, assignment }: AssignmentProps) => {
  const { course, role, fetchCourse } = useCourseContext();
  const canEdit = role === "instructor";

  const { title, description, total, weight, dueDate, files } = assignment;

  const [editMode, setEditMode] = useState<boolean>(false);
  const [editTitle, setEditTitle] = useState<string>(title);
  const [editDescription, setEditDescription] = useState<string>(description);
  const [editTotal, setEditTotal] = useState<number>(total);
  // Kept as typed so decimals ("0.5") survive; the date in datetime-local form.
  const [editWeight, setEditWeight] = useState<string>(String(weight));
  const [editDueDate, setEditDueDate] = useState<string>(toLocalInput(dueDate));
  const dueChanged = editDueDate !== toLocalInput(dueDate);

  const [deletingAssignment, setDeletingAssignment] = useState<boolean>(false);

  const [chevronDown, setChevronDown] = useState<boolean>(true);
  const toggleChevron = () => {
    setChevronDown(!chevronDown);
  };

  const toggleEditMode = async () => {
    if (
      editMode &&
      (title !== editTitle ||
        description !== editDescription ||
        total !== editTotal ||
        weight !== Number(editWeight) ||
        dueChanged)
    ) {
      try {
        // The due date only when changed: the input drops seconds.
        await api.patch(`/assignments/${course?._id}/${assignment._id}`, {
          title: editTitle,
          description: editDescription,
          ...(dueChanged && { dueDate: toDueIso(editDueDate) }),
          total: editTotal,
          weight: Number(editWeight),
        });
        toast.success(`Assignment ${title} updated successfully!`);
        fetchCourse(course?._id || "");
      } catch (error) {
        handleAxiosError(error);
        setEditTitle(title);
        setEditDescription(description);
        setEditTotal(total);
        setEditWeight(String(weight));
        setEditDueDate(toLocalInput(dueDate));
      }
    }
    setEditMode(!editMode);
  };

  const deleteAssignment = async () => {
    try {
      await api.delete(`/assignments/${course?._id}/${assignment._id}`);
      toast.success(`Assignment ${title} deleted successfully!`);
      fetchCourse(course?._id || "");
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <>
      {deletingAssignment && (
        <DeleteAssignmentModal
          assignmentTitle={title}
          handleClose={() => setDeletingAssignment(false)}
          deleteAssignment={deleteAssignment}
        />
      )}

      <div className="flex flex-col h-fit w-full gap-0 relative">
        {/* TOP SECTION */}
        <div className="w-full h-fit flex flex-col sm:flex-row justify-between gap-4 px-4 sm:px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md">
          {/* TITLE */}
          <div className="flex flex-wrap gap-x-8 gap-y-2 w-full min-w-0 justify-start items-center">
            <h3>{index}</h3>
            {editMode ? (
              <div className="relative w-full h-fit flex items-center">
                <Input
                  name={`title-${index}`}
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
                {title !== editTitle && (
                  <div
                    className="absolute right-4 top-0 bottom-0
                flex justify-center items-center"
                  >
                    <Undo
                      color="var(--purple-600)"
                      onClick={() => setEditTitle(title)}
                      size={24}
                    />
                  </div>
                )}
              </div>
            ) : (
              <h3 className="break-words">{title}</h3>
            )}
            {assignment.released && !editMode && (
              <span className="shrink-0 label-sm px-3 py-1 rounded-full bg-green-100 text-green-700">Released</span>
            )}
          </div>

          <div className="flex gap-4 items-center ">
            {/* EDIT AND DELETE: instructor only */}
            {canEdit && (
              <>
                <IconButton icon={editMode ? "check" : "edit"} onClick={toggleEditMode} />
                <IconButton icon={"trash"} onClick={() => setDeletingAssignment(true)} />
              </>
            )}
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
              {editMode ? (
                <div className="relative w-full h-fit flex">
                  <Input
                    name={`description-${index}`}
                    type="textarea"
                    label="Description"
                    rows={3}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full px-2 py-2 pr-12 bg-white rounded-lg border border-[#d8dadc] label-sm"
                  />
                  {description !== editDescription && (
                    <div className="absolute right-4 top-8 flex justify-center items-center">
                      <Undo
                        color="var(--purple-600)"
                        onClick={() => setEditDescription(description)}
                        size={24}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="label-sm w-full whitespace-pre-wrap break-words">
                  {description ? description : "N/A"}
                </div>
              )}

              {/* Total */}
              {editMode ? (
                <div className="relative w-full h-fit flex items-center">
                  <Input
                    name={`total-${index}`}
                    type="number"
                    label="Points"
                    description="Total points for this assignment"
                    value={editTotal || ""}
                    onChange={(e) => setEditTotal(parseInt(e.target.value))}
                    className="w-full px-2 py-2 bg-white rounded-lg border border-[#d8dadc] label-sm"
                  />
                  {total !== editTotal && (
                    <div className="absolute right-8 bottom-0 h-[38px] flex justify-center items-center">
                      <Undo
                        color="var(--purple-600)"
                        onClick={() => setEditTotal(total)}
                        size={24}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex gap-3 w-full">
                  <div className="label-sm font-semibold text-lms-purple-500">
                    Points
                  </div>
                  <div className="label-sm w-full">{plural(total, "point")}</div>
                </div>
              )}

              {/* Weight */}
              {editMode ? (
                <div className="relative w-full h-fit flex items-center">
                  <Input
                    name={`weight-${index}`}
                    type="number"
                    label="Weight"
                    extendedLabel="Percentage of total course grade"
                    step="any"
                    value={editWeight}
                    onChange={(e) => setEditWeight(e.target.value)}
                    className="w-full px-2 py-2 bg-white rounded-lg border border-[#d8dadc] label-sm"
                  />
                  {weight !== Number(editWeight) && (
                    <div className="absolute right-8 bottom-0 h-[38px] flex justify-center items-center">
                      <Undo
                        color="var(--purple-600)"
                        onClick={() => setEditWeight(String(weight))}
                        size={24}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex gap-3 w-full items-center">
                  <div className="label-sm font-semibold text-lms-purple-500">
                    Weight
                  </div>
                  <div className="label-sm w-full">
                    {weight}% of final course grade
                  </div>
                </div>
              )}

              {/* Due Date */}
              {editMode ? (
                <div className="relative w-full h-fit flex items-end gap-4">
                  <Input
                    name={`dueDate-${index}`}
                    type="datetime-local"
                    label="Due Date"
                    description="Optional, in your local time"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full px-2 py-2 bg-white rounded-lg border border-[#d8dadc] label-sm"
                  />
                  {(editDueDate || dueChanged) && (
                    <div className="h-[38px] shrink-0 flex items-center gap-4">
                      {editDueDate && (
                        <button type="button" className="label-sm text-lms-purple-500 text-nowrap" onClick={() => setEditDueDate("")}>
                          Clear
                        </button>
                      )}
                      {dueChanged && (
                        <Undo
                          className="shrink-0 cursor-pointer"
                          color="var(--purple-600)"
                          onClick={() => setEditDueDate(toLocalInput(dueDate))}
                          size={24}
                        />
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex gap-3 w-full">
                  <div className="label-sm font-semibold text-lms-purple-500 w-fit text-nowrap">
                    Due Date
                  </div>
                  <div className="label-sm w-full">{dueLabel(dueDate)}</div>
                </div>
              )}

              {/* FILES ARRAY */}
              <div className="label-sm font-semibold text-lms-purple-500">
                Files
              </div>
              <div className="flex gap-4 w-full flex-wrap items-center">
                {files?.map((file, index) => (
                  <AssignmentFile
                    file={file}
                    key={index}
                    assignment={assignment}
                  />
                ))}
                {canEdit && <AddFileButton assignment={assignment} />}
              </div>

              <Link
                href={`/manageCourses/${course?._id}/assignments/${assignment._id}`}
                className="label-sm font-semibold text-lms-purple-500 w-fit"
              >
                Submissions and grading
              </Link>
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

type DeleteAssignmentModalProps = {
  assignmentTitle: string;
  handleClose: () => void;
  deleteAssignment: () => void;
};

const DeleteAssignmentModal = ({
  assignmentTitle,
  handleClose,
  deleteAssignment,
}: DeleteAssignmentModalProps) => {
  return (
    <Modal
      title={"Delete Assignment?"}
      closeModal={handleClose}
      footer={<Button text={"Delete Assignment"} onClick={deleteAssignment} />}
    >
      <div className="label text-center">
        Are you sure you want to delete the assignment{" "}
        <span className="label-bold">{assignmentTitle}</span>?<br />
        This action cannot be undone!
      </div>
    </Modal>
  );
};
