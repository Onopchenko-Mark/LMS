import Button from "@/components/Buttons/Button";
import { Announcement } from "@/schema/announcement.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { formatDateTime } from "@/utils/dueDate";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Dispatch, SetStateAction, useState } from "react";
import toast from "react-hot-toast";
import { useCourseContext } from "@/context/CourseContext";
import { useParams } from "next/navigation";
import ConfirmDeleteModal from "@/components/layouts/ConfirmDeleteModal";

type AnnounceProps = {
  announcement: Announcement;
  setEditModalOpen: Dispatch<SetStateAction<boolean>>;
};

const Announce = ({ announcement, setEditModalOpen }: AnnounceProps) => {
  const { id } = useParams<{ id: string }>();

  const { _id, title, content, createdAt, postedBy } = announcement;

  // Chevron
  const [chevronDown, setChevronDown] = useState<boolean>(false);
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false);

  const toggleChevron = () => {
    setChevronDown(!chevronDown);
  };

  const { fetchCourse } = useCourseContext();

  // Delete, once confirmed
  const handleDelete = async () => {
    try {
      await api.delete(`announcements/${_id}`);
      toast.success(
        `Successfully deleted the announcement with title ${title}`
      );
      await fetchCourse(id); // Fetch updated course data
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <>
      {confirmingDelete && (
        <ConfirmDeleteModal
          title="Delete announcement?"
          confirmText="Delete"
          onConfirm={handleDelete}
          closeModal={() => setConfirmingDelete(false)}
        >
          Are you sure you want to delete the announcement <span className="label-bold">{title}</span>?
        </ConfirmDeleteModal>
      )}
      <div className="flex flex-col h-fit w-full gap-0 relative">
        <div className="w-full h-fit flex justify-between px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md">
          {/* TITLE */}
          <div className="flex gap-4 w-full justify-start items-center">
            <h3>{title}</h3>
          </div>

          {/* TOGGLE */}
          {chevronDown ? (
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
          )}
        </div>
        {chevronDown && (
          <div className="w-full flex flex-col gap-4 px-8 py-4 bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
            <div className="label-sm w-full whitespace-pre-wrap break-words">{content}</div>
            <div className="label-sm w-fit ml-auto">
              {formatDateTime(createdAt)} <br />
              {postedBy}
            </div>

            <div className="flex gap-4 justify-end">
              <Button
                text={"Delete"}
                appearance={"hollow"}
                onClick={() => setConfirmingDelete(true)}
              />
              <Button
                text={"Edit"}
                appearance={"normal"}
                onClick={() => setEditModalOpen(true)}
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Announce;
