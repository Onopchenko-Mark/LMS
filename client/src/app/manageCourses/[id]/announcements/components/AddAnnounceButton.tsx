"use client";
import IconButton from "@/components/Buttons/IconButton";
import { Plus } from "lucide-react";
import Input from "@/components/Inputs/Input";
import { useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/Buttons/Button";
import handleAxiosError from "@/utils/handleAxiosError";
import api from "@/utils/axiosInstance";
import { useParams } from "next/navigation";
import { useCourseContext } from "@/app/manageCourses/CourseContext";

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

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await api.post(`/announcements/${id}`, {
        title: title,
        content: content,
      });
      toast.success(`Announcement ${title} is added successfully!`);
      await fetchCourse(id); // Fetch updated course data
    } catch (error) {
      handleAxiosError(error);
    } finally {
      setIsModalOpen(false);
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
          onClick={() => setIsModalOpen(false)}
          icon={"close"}
          className="absolute top-4 right-4"
        />
        <h3 className="w-full text-center">New Announcement</h3>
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
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </form>
        <Button
          onClick={onSubmit}
          text="Add Announcement"
          appearanceType="normal"
        />
      </div>
    </div>
  );
};
