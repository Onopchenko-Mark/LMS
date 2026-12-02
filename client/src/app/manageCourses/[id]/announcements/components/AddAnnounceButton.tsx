"use client";
import { Plus } from "lucide-react";
import Input from "@/components/Inputs/Input";
import { useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/Buttons/Button";
import handleAxiosError from "@/utils/handleAxiosError";
import api from "@/utils/axiosInstance";
import { useParams } from "next/navigation";
import { useCourseContext } from "@/context/CourseContext";
import Modal from "@/components/layouts/Modal";

const AddAnnounceButton = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleAddAnnounce = () => {
    setIsModalOpen(true);
  };

  return (
    <>
      {isModalOpen && <AddAnnounceModal setIsModalOpen={setIsModalOpen} />}

      <div
        className="outline outline-2 outline-lms-purple-500 w-full h-fit rounded-md p-8 flex justify-between items-center cursor-pointer"
        onClick={handleAddAnnounce}
      >
        <h3 className="text-lms-purple-500">New Announcement</h3>
        <Plus size={48} color="var(--purple-500)" />
      </div>
    </>
  );
};

export default AddAnnounceButton;

type AddAnnounceModalProps = {
  setIsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

const AddAnnounceModal: React.FC<AddAnnounceModalProps> = ({
  setIsModalOpen,
}) => {
  const { id } = useParams<{ id: string }>();
  const { fetchCourse } = useCourseContext();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  // Closes only on success, so a failed post keeps the typed text for a retry
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await api.post(`/announcements/${id}`, { title, content });
      toast.success(`Announcement ${title} is added successfully!`);
      setIsModalOpen(false);
      fetchCourse(id); // fetchCourse handles its own errors
    } catch (error) {
      handleAxiosError(error);
      setSaving(false);
    }
  };

  return (
    <Modal title="New Announcement" closeModal={() => setIsModalOpen(false)}>
      <form
        onSubmit={onSubmit}
        className="w-full h-fit flex flex-col gap-4 items-center"
      >
        <Input
          type="text"
          name="title"
          placeholder={"Title"}
          label={"Title"}
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Input
          type="textarea"
          label={"Content"}
          name={"content"}
          placeholder={"Content"}
          rows={3}
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <Button
          type="submit"
          text={saving ? "Saving..." : "Add Announcement"}
          appearance="normal"
          disabled={saving}
        />
      </form>
    </Modal>
  );
};
