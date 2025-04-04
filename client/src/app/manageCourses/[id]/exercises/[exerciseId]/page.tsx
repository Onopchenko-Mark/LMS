"use client";

import OutputPanel from "./_codeEditor/OutputPanel";
import EditorPanel from "./_codeEditor/EditorPanel";
import { Undo2 } from "lucide-react";

import useEditor, {
  EditorContextProvider,
} from "@/app/manageCourses/[id]/exercises/[exerciseId]/_codeEditor/EditorContext";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useCourseContext } from "@/app/manageCourses/CourseContext";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import ErrorScreen from "@/components/layouts/ErrorScreen";
import EditorNavigation from "./_codeEditor/EditorNavigation";

const CodeEditorPage = () => {
  const { exerciseId } = useParams<{ exerciseId: string }>();

  return (
    <EditorContextProvider>
      <div className="w-full h-full col-span-2">
        <CodeEditorPanel exerciseId={exerciseId} />
      </div>
    </EditorContextProvider>
  );
};

export default CodeEditorPage;

const CodeEditorPanel = ({ exerciseId }: { exerciseId: string }) => {
  const { course } = useCourseContext();
  const { exercise, fetchExercise } = useEditor();
  const router = useRouter();

  // Loads the exercise data when the page loads
  useEffect(() => {
    if (course) fetchExercise(course._id, exerciseId);
  }, [course, exerciseId]);

  if (!course) return null;

  if (exercise === undefined)
    return <LoadingSpinner text="Loading exercise..." />;
  if (exercise === null) return <ErrorScreen text="Couldn't load exercise" />;

  return (
    <div className="p-page px-[5vw] w-full h-screen relative">
      {/* Back to Course Button */}
      <div
        className="fixed top-4 left-4 mx-auto h-fit w-fit p-4 bg-white/90 rounded shadow-medium border border-white/80 backdrop-blur-lg flex justify-center items-center transition hover:bg-white active:scale-95 button-hover-effect gap-4 cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          router.back();
        }}
      >
        <Undo2 color="var(--purple-600)" />
        <div className="label text-lms-purple-600">Back to Course</div>
      </div>
      <div className="w-full h-full flex flex-col gap-4 ">
        <h3 className="text-lms-black-300">
          {exercise?.title} Exercise Code Editor
        </h3>
        <div className="grid grid-cols-[1fr_4fr_2fr] items-start gap-4">
          <EditorNavigation />
          <EditorPanel />
          <OutputPanel />
        </div>
      </div>
    </div>
  );
};
