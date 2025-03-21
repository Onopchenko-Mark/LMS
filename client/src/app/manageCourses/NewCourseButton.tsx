import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";

const NewCourseButton = () => {
  const router = useRouter();

  return (
    <button
      className="relative w-full h-full overflow-hidden rounded-xl shadow-medium border-2 border-lms-purple-600 cursor-pointer button-hover-effect"
      onClick={() => router.push("/createCourse")}
    >
      <Plus className="text-lms-purple-600 absolute inset-0 m-auto" size={64} />
      <div className="label text-lms-purple-600 flex items-end justify-center h-full w-full">
        Create a new course
      </div>
    </button>
  );
};

export default NewCourseButton;
