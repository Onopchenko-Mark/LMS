import { useCourseContext } from "@/context/CourseContext";
import useEditor, { EditorContextProvider } from "./EditorContext";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect } from "react";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import ErrorScreen from "@/components/layouts/ErrorScreen";
import { ChevronLeft } from "lucide-react";
import EditorNavigation from "./EditorNavigation";
import EditorPanel from "./EditorPanel";
import OutputPanel from "./OutputPanel";
import { LANGUAGE_CONFIG } from "./constants";

type CodeEditorProps = {
  exerciseId: string;
};

const CodeEditor = ({ exerciseId }: CodeEditorProps) => (
  <EditorContextProvider>
    <CodeEditorPanel exerciseId={exerciseId} />
  </EditorContextProvider>
);

export default CodeEditor;

const CodeEditorPanel = ({ exerciseId }: { exerciseId: string }) => {
  const { course, loadingCourse } = useCourseContext();
  const { exercise, fetchExercise } = useEditor();
  // Exercises open from a module, in the student or the staff view of the course
  const modulesUrl = `${usePathname().split("/exercises/")[0]}/modules`;

  // Loads the exercise once per course and exercise id; a user change (e.g. logout) does not refetch
  const courseId = course?._id;
  useEffect(() => {
    if (courseId) fetchExercise(courseId, exerciseId);
  }, [courseId, exerciseId, fetchExercise]);

  // The student exercise route skips the course layout's guards, so show them here. Keyed on
  // course, not loadingCourse, so a course refresh never unmounts the editor.
  if (!course)
    return loadingCourse ? (
      <LoadingSpinner text="Loading course..." />
    ) : (
      <ErrorScreen text="Couldn't load course info" />
    );

  if (exercise === undefined)
    return <LoadingSpinner text="Loading exercise..." />;
  if (exercise === null) return <ErrorScreen text="Couldn't load exercise" />;

  return (
    <div className="flex flex-col gap-6 px-gutter py-8 lg:h-page lg:min-h-[40rem]">
      <header className="flex flex-col items-start gap-2">
        <Link href={modulesUrl} className="flex items-center gap-1 label-sm text-lms-purple-500 hover:text-lms-purple-600">
          <ChevronLeft size={18} /> Back to {course.title}
        </Link>
        <h3 className="break-words">{exercise.title}</h3>
        <p className="label-sm">{LANGUAGE_CONFIG[exercise.language].label} exercise</p>
      </header>
      {/* One workbench: files, editor and output side by side, stacked on small screens */}
      <div className="grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl bg-lms-black-500 shadow-large ring-1 ring-white/5 max-lg:divide-y lg:min-h-0 lg:flex-1 lg:grid-cols-[12rem_minmax(0,1fr)_20rem] lg:divide-x divide-white/10">
        <EditorNavigation />
        <EditorPanel />
        <OutputPanel />
      </div>
    </div>
  );
};
