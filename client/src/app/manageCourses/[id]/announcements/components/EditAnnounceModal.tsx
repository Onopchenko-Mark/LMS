import Button from "@/components/Buttons/Button";
import IconButton from "@/components/Buttons/IconButton";
import Input from "@/components/Inputs/Input";
import { Announcement } from "@/schema/announcement.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { Dispatch, SetStateAction, useState } from "react";
import toast from "react-hot-toast";

type EditAnnounceModalProps = {
  cid: string;
  announcement: Announcement;
  setEditModalOpen: Dispatch<SetStateAction<boolean>>;
  fetchCourse: (id: string) => Promise<void>;
};

const EditAnnounceModal = ({
  announcement,
  setEditModalOpen,
  fetchCourse,
  cid,
}: EditAnnounceModalProps) => {
  const { _id, title, content } = announcement;

  const [editTitle, setEditTitle] = useState<string>(title);
  const [editContent, setEditContent] = useState<string>(content);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.patch(`announcements/${_id}`, {
        title: editTitle,
        content: editContent,
      });
      toast.success(`Successfully edit the announcement.`);
      setEditModalOpen(false);
      fetchCourse(cid);
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <div
      className="fixed inset-0 backdrop-blur-sm justify-center items-center gap-2.5 inline-flex z-50 py-12"
      style={{
        background:
          "radial-gradient(105.86% 61.37% at 50% 50%, rgba(0, 0, 0, 0.60) 0%, rgba(58, 58, 58, 0.60) 100%)",
      }}
    >
      <div className="px-24 w-[35vw] max-h-[80vh] py-12 bg-white rounded-2xl flex-col justify-start items-center gap-12 inline-flex overflow-y-scroll relative no-scrollbar">
        <IconButton
          onClick={() => setEditModalOpen(false)}
          icon={"close"}
          className="absolute top-4 right-4"
        />
        <h3 className="w-full text-center">Edit Announcement</h3>
        <form
          onSubmit={onSubmit}
          className="w-full h-fit flex flex-col gap-4 items-center"
        >
          <Input
            type={"text"}
            name={"title"}
            label={"Title"}
            required
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
          />
          <Input
            type={"textarea"}
            label={"Content"}
            name={"content"}
            rows={3}
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
          />
          <Button
            type="submit"
            text="Edit Announcement"
            appearanceType="normal"
          />
        </form>
      </div>
    </div>
  );
};

export default EditAnnounceModal;
