import { useCourseContext } from "@/context/CourseContext";
import useEditor, { EditorContextProvider } from "./EditorContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import ErrorScreen from "@/components/layouts/ErrorScreen";
import { Undo2 } from "lucide-react";
import EditorNavigation from "./EditorNavigation";
import EditorPanel from "./EditorPanel";
import OutputPanel from "./OutputPanel";
import { useAuth } from "@/context/AuthContext";

type CodeEditorProps = {
  exerciseId: string;
};

const CodeEditor = ({ exerciseId }: CodeEditorProps) => {
  return (
    <EditorContextProvider>
      <div className="w-full h-full col-span-2">
        <CodeEditorPanel exerciseId={exerciseId} />
      </div>
    </EditorContextProvider>
  );
};

export default CodeEditor;

const CodeEditorPanel = ({ exerciseId }: { exerciseId: string }) => {
  const { user } = useAuth();
  const { course } = useCourseContext();
  const { exercise, fetchExercise, setIsInstructor } = useEditor();
  const router = useRouter();

  // Loads the exercise once per course and exercise id; a user change (e.g. logout) does not refetch
  const courseId = course?._id;
  useEffect(() => {
    if (courseId) fetchExercise(courseId, exerciseId);
  }, [courseId, exerciseId, fetchExercise]);

  useEffect(() => {
    setIsInstructor(!!user && course?.instructor._id === user._id);
  }, [course, user, setIsInstructor]);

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
