"use client";
import Module from "@/schema/module.types";
import Activity from "@/schema/activity.types";
import { ChevronDown, ChevronUp, Undo2 as Undo } from "lucide-react";
import { useState } from "react";
import AddActivityButton from "../material/AddActivityButton";
import AddExerciseModal from "../material/modals/AddExerciseModal";
import QuizDetailsModal from "../material/modals/QuizDetailsModal";
import AddFileButton from "../material/AddFileButton";
import ModuleFile from "../material/ModuleFile";
import IconButton from "@/components/Buttons/IconButton";
import Input from "@/components/Inputs/Input";
import api from "@/utils/axiosInstance";
import { useCourseContext } from "@/context/CourseContext";
import toast from "react-hot-toast";
import handleAxiosError from "@/utils/handleAxiosError";
import Modal from "@/components/layouts/Modal";
import Button from "@/components/Buttons/Button";
import ModuleActivity from "../material/ModuleActivity";

type ModuleProps = {
  index: number;
  module: Module;
  // Instructor reordering; undefined disables the button (an end of the list, or a save running)
  moveUp?: () => void;
  moveDown?: () => void;
};

const CourseModule: React.FC<ModuleProps> = ({ index, module, moveUp, moveDown }) => {
  const {
    course,
    role,
    currentModule,
    setCurrentModule,
    fetchCourse,
    updateCourseModule,
  } = useCourseContext();
  const { title, description, files } = module;
  // TAs see modules read-only
  const canEdit = role === "instructor";
  const [chevronDown, setChevronDown] = useState<boolean>(true);

  // Track if the user is interacting with the module
  const onInteraction = () => {
    setCurrentModule(module);
  };

  const onInteractionEnd = async () => {
    if (!currentModule) return;
    // Update the module that the user interacted with
    await updateCourseModule(currentModule._id);
    setCurrentModule(null);
  };

  // Edit mode states
  const [editMode, setEditMode] = useState<boolean>(false);
  const [editTitle, setEditTitle] = useState<string>(title);
  const [editDescription, setEditDescription] = useState<string>(description);

  // Confirmation state for deleting a module (Are you sure you want to delete this module?)
  const [deletingModule, setDeletingModule] = useState<boolean>(false);

  const toggleChevron = () => {
    setChevronDown(!chevronDown);
  };

  const toggleEditMode = async () => {
    if (editMode && (title !== editTitle || description !== editDescription)) {
      // Save changes
      try {
        await api.patch(`/modules/${course?._id}/${module._id}`, {
          title: editTitle,
          description: editDescription,
        });
        toast.success(`Module ${title} updated successfully!`);
        fetchCourse(course?._id || "");
      } catch (error) {
        handleAxiosError(error);
        // Drop the rejected values so reopening shows the stored module
        setEditTitle(title);
        setEditDescription(description);
      }
    }
    setEditMode(!editMode);
  };

  const deleteModule = async () => {
    try {
      await api.delete(`/modules/${course?._id}/${module._id}`);
      toast.success(`Module ${title} deleted successfully!`);
      fetchCourse(course?._id || "");
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <>
      {deletingModule && (
        <DeleteModuleModal
          moduleTitle={title}
          activities={module.activities}
          closeModal={() => setDeletingModule(false)}
          deleteModule={deleteModule}
        />
      )}
      <div className="flex flex-col h-fit w-full gap-0 relative">
        {/* EDITING ICONS */}

        {/* TOP SECTION */}
        <div className="w-full h-fit flex flex-wrap justify-between gap-4 px-4 sm:px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md">
          {/* TITLE */}
          <div className="flex gap-4 sm:gap-8 flex-1 basis-56 min-w-0 justify-start items-center break-words">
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
              <h3>{title}</h3>
            )}
          </div>

          <div className="flex gap-2 sm:gap-4 items-center shrink-0 ml-auto">
            {canEdit && (
              <>
                <IconButton icon="up" ariaLabel="Move module up" onClick={moveUp} disabled={!moveUp} />
                <IconButton icon="down" ariaLabel="Move module down" onClick={moveDown} disabled={!moveDown} />
                <IconButton icon={editMode ? "check" : "edit"} onClick={toggleEditMode} />
                <IconButton icon={"trash"} onClick={() => setDeletingModule(true)} />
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
              {editMode ? (
                <div className="relative w-full h-fit flex">
                  <Input
                    name={`description-${index}`}
                    type="textarea"
                    rows={3}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full px-2 py-2 pr-12 bg-white rounded-lg border border-[#d8dadc] label-sm"
                  />
                  {description !== editDescription && (
                    <div className="absolute right-4 top-2 flex justify-center items-center">
                      <Undo
                        color="var(--purple-600)"
                        onClick={() => setEditDescription(description)}
                        size={24}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="label-sm w-full whitespace-pre-wrap break-words">{description}</div>
              )}

              <div className="flex flex-col gap-4 w-full">
                {/* ACTIVITIES ARRAY */}
                {(canEdit || module.activities.length > 0) && <div className="label-sm text-lms-purple-500">Activities</div>}
                <div className="flex gap-4 w-full flex-wrap items-center">
                  {module.activities.map((activity, index) => (
                    <ModuleActivity
                      activity={activity}
                      key={index}
                      module={module}
                    />
                  ))}
                  {canEdit && (
                    <>
                      <AddActivityButton text="Add Exercise" Modal={AddExerciseModal} {...{ onInteraction, onInteractionEnd }} />
                      <AddActivityButton text="Add Quiz" Modal={QuizDetailsModal} {...{ onInteraction, onInteractionEnd }} />
                    </>
                  )}
                </div>

                {/* FILES ARRAY */}
                {(canEdit || files.length > 0) && <div className="label-sm text-lms-purple-500">Files</div>}
                <div className="flex gap-4 w-full flex-wrap items-center">
                  {files.map((file, index) => (
                    <ModuleFile module={module} file={file} key={index} />
                  ))}
                  {canEdit && (
                    <AddFileButton
                      onInteraction={onInteraction}
                      onInteractionEnd={onInteractionEnd}
                    />
                  )}
                </div>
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

export default CourseModule;

type DeleteModuleModalProps = {
  moduleTitle: string;
  activities: Activity[];
  closeModal: () => void;
  deleteModule: () => void;
};

// The server deletes a module's quizzes (with attempts) and exercises with it; assignments stay.
export const DeleteModuleModal = ({
  moduleTitle,
  activities,
  closeModal,
  deleteModule,
}: DeleteModuleModalProps) => {
  const quizzes = activities.filter((a) => a.type === "Quiz").length;
  const exercises = activities.filter((a) => a.type === "Exercise").length;
  const parts = [
    quizzes && `${quizzes} ${quizzes === 1 ? "quiz" : "quizzes"} (with all student attempts)`,
    exercises && `${exercises} ${exercises === 1 ? "exercise" : "exercises"}`,
  ].filter(Boolean);
  return (
    <Modal
      title={"Delete Module?"}
      closeModal={closeModal}
      footer={<Button text={"Delete Module"} onClick={deleteModule} />}
    >
      <div className="label text-center">
        Are you sure you want to delete the module{" "}
        <span className="label-bold">{moduleTitle}</span>?<br />
        {parts.length > 0 && (
          <>
            This also deletes {parts.join(" and ")} in this module. Assignments linked here are kept on the Assignments tab.
            <br />
          </>
        )}
        This action cannot be undone!
      </div>
    </Modal>
  );
};
