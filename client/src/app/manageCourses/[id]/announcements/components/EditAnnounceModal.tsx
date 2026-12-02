import Button from "@/components/Buttons/Button";
import Input from "@/components/Inputs/Input";
import Modal from "@/components/layouts/Modal";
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
    <Modal title="Edit Announcement" closeModal={() => setEditModalOpen(false)}>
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
        <Button type="submit" text="Edit Announcement" appearance="normal" />
      </form>
    </Modal>
  );
};

export default EditAnnounceModal;
