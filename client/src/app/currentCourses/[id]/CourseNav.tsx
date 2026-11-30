import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import NavElement from "@/components/layouts/Nav/NavElement";
import Button from "@/components/Buttons/Button";
import Modal from "@/components/layouts/Modal";
import { CoursePages } from "./constants";
import { useCourseContext } from "@/context/CourseContext";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { FileText as DocumentIcon } from "lucide-react";

const CourseNav = ({ selected }: { selected?: string }) => {
  const { course, role } = useCourseContext();

  return (
    <div className="flex gap-3 w-full overflow-x-auto pb-2 max-lg:[&>*]:shrink-0 max-lg:[&>*]:w-auto lg:flex-col lg:gap-6 lg:items-start lg:pb-0">
      {Object.entries(CoursePages).map(([name, info]) => (
        <NavElement
          key={name}
          label={info.label}
          Icon={info.Icon}
          active={selected === name}
          url={`/currentCourses/${course?._id}${info.url}`}
        />
      ))}
      <NavElement
        label={"Document"}
        Icon={DocumentIcon}
        active={false}
        url={`/textEditor/${course?._id}`}
      />
      {course && role === "student" && <LeaveCourse courseId={course._id} title={course.title} />}
    </div>
  );
};

export default CourseNav;

// Students only, after a confirmation; the dashboard follows.
const LeaveCourse = ({ courseId, title }: { courseId: string; title: string }) => {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const leave = async () => {
    setLeaving(true);
    try {
      await api.post(`/courses/${courseId}/leave`);
      toast.success(`You left ${title}`);
      router.push("/dashboard");
    } catch (error) {
      handleAxiosError(error);
      setLeaving(false);
    }
  };

  return (
    <>
      <Button text="Leave course" appearance="hollow" onClick={() => setConfirming(true)} />
      {confirming && (
        <Modal
          title="Leave course?"
          closeModal={() => setConfirming(false)}
          footer={<Button text="Leave course" disabled={leaving} onClick={leave} />}
        >
          <p className="label text-center">
            You will lose access to <span className="label-bold">{title}</span>. Your submissions, quiz attempts and
            grades are kept, and the instructor still sees them in the gradebook as withdrawn. Your notes are kept but
            stay closed until you rejoin; a public course can be joined again at any time.
          </p>
        </Modal>
      )}
    </>
  );
};
