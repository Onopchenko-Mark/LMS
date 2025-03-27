"use client";
import { useState } from "react";
import AddButton from "./AddButton";

import { ActivityCategory } from "@/schema/activity.types";
import {
  FileQuestion as QuizIcon,
  FlaskConical as ExerciseIcon,
  ClipboardList as AssignmentIcon,
} from "lucide-react";
import AddExerciseModal from "./modals/AddExerciseModal";

type AddActivityButtonProps = {
  onInteraction: () => void;
  onInteractionEnd: () => void;
};

const AddActivityButton = ({
  onInteraction,
  onInteractionEnd,
}: AddActivityButtonProps) => {
  const [showSelector, setShowSelector] = useState(false);
  const [selectedActivity, setSelectedActivity] =
    useState<ActivityCategory | null>(null);

  const handleAddButtonClick = () => {
    onInteraction();
    setShowSelector((prev) => !prev);
  };

  const closeModal = () => {
    onInteractionEnd();
    setSelectedActivity(null);
  };

  return (
    <>
      <div className="relative">
        <AddButton text="Add Activity" onClick={handleAddButtonClick} />
        {showSelector && (
          <ActivitySelector setSelectedActivity={setSelectedActivity} />
        )}
      </div>
      {selectedActivity === "Exercise" ? (
        <AddExerciseModal closeModal={closeModal} />
      ) : null}
    </>
  );
};

export default AddActivityButton;

const ActivityTypes: ActivityCategory[] = ["Exercise", "Quiz", "Assignment"];
const ActivityToIconMap: Record<
  ActivityCategory,
  React.FC<React.SVGProps<SVGSVGElement>>
> = {
  Exercise: ExerciseIcon,
  Quiz: QuizIcon,
  Assignment: AssignmentIcon,
};

type ActivitySelectorProps = {
  setSelectedActivity: React.Dispatch<
    React.SetStateAction<ActivityCategory | null>
  >;
};

const ActivitySelector = ({ setSelectedActivity }: ActivitySelectorProps) => {
  const handleActivitySelect = (activity: ActivityCategory) => {
    setSelectedActivity(activity);
  };

  return (
    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-3 h-fit w-fit bg-white/10 rounded-lg shadow-medium border border-white backdrop-blur-md flex flex-col gap-2 justify-center items-center">
      {ActivityTypes.map((type) => {
        const ActivityIcon = ActivityToIconMap[type];
        return (
          <button
            onClick={() => handleActivitySelect(type)}
            key={type}
            className="flex items-center gap-2 px-4 py-2 w-full bg-white/60 rounded shadow-medium border border-white/50 backdrop-blur-lg transition hover:bg-white/80 active:scale-95 button-hover-effect"
          >
            <ActivityIcon color="var(--purple-600)" />
            <div className="label text-lms-purple-600">{type}</div>
          </button>
        );
      })}
    </div>
  );
};
