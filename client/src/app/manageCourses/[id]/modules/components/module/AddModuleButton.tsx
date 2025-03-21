"use client";
import IconButton from "@/components/Buttons/IconButton";
import { Plus } from "lucide-react";
import Input from "@/components/Inputs/Input";
import { useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/Buttons/Button";
import FileUpload from "@/components/Inputs/FileUpload";
import api from "@/utils/axiosInstance";
import { useCourseContext } from "@/app/manageCourses/CourseContext";
import handleAxiosError from "@/utils/handleAxiosError";
import { addModuleToCourse } from "../../moduleService";

const AddModuleButton = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleAddModule = () => {
    setIsModalOpen(true);
  };

  return (
    <>
      {isModalOpen && <AddModuleModal setIsModalOpen={setIsModalOpen} />}

      <div
        className="outline outline-2 outline-lms-purple-500 w-full h-fit rounded-md p-8 flex justify-between items-center cursor-pointer"
        onClick={() => handleAddModule()}
      >
        <h3 className="text-lms-purple-500">New Module</h3>
        <Plus size={48} color="var(--purple-500)" />
      </div>
    </>
  );
};

export default AddModuleButton;

type AddModuleModalProps = {
  setIsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

const AddModuleModal: React.FC<AddModuleModalProps> = ({ setIsModalOpen }) => {
  const [moduleTitle, setModuleTitle] = useState("");
  const [moduleDescription, setModuleDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);

  const { course, fetchCourse } = useCourseContext();

  if (!course) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const addedModuleTitle = await addModuleToCourse(
        course._id,
        moduleTitle,
        moduleDescription,
        files
      );
      toast.success(`Module ${addedModuleTitle} added successfully!`);
      fetchCourse(course._id || "");
      setIsModalOpen(false);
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
          onClick={() => setIsModalOpen(false)}
          icon={"close"}
          className="absolute top-4 right-4"
        />
        <h3 className="w-full text-center">New Module</h3>
        <form
          onSubmit={handleSubmit}
          className="w-full h-fit flex flex-col gap-4 items-center"
        >
          <Input
            type="text"
            name="name"
            placeholder={"Module Name"}
            label={"Name"}
            required
            value={moduleTitle}
            onChange={(e) => setModuleTitle(e.target.value)}
          />
          <Input
            type="textarea"
            label={"Module Description"}
            name={"about"}
            placeholder={"Module Description"}
            rows={3}
            value={moduleDescription}
            onChange={(e) => setModuleDescription(e.target.value)}
          />
          <FileUpload files={files} setFiles={setFiles} />
        </form>
        <Button onClick={handleSubmit} text="Add Module" appearance="normal" />
      </div>
    </div>
  );
};
