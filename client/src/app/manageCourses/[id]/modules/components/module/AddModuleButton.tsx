"use client";
import { Plus } from "lucide-react";
import Input from "@/components/Inputs/Input";
import { useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/Buttons/Button";
import FileUpload, { MAX_UPLOAD_FILES } from "@/components/Inputs/FileUpload";
import handleAxiosError from "@/utils/handleAxiosError";
import { addModuleToCourse } from "../../../../services/moduleService";
import { useCourseContext } from "@/context/CourseContext";
import Modal from "@/components/layouts/Modal";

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
  const [saving, setSaving] = useState(false);

  const { course, fetchCourse } = useCourseContext();

  if (!course) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length > MAX_UPLOAD_FILES)
      return toast.error(`You can upload up to ${MAX_UPLOAD_FILES} files at a time.`);
    if (saving) return;
    setSaving(true);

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
      setSaving(false);
    }
  };

  return (
    <Modal title="New Module" closeModal={() => setIsModalOpen(false)}>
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
        <FileUpload files={files} setFiles={setFiles} maxFiles={MAX_UPLOAD_FILES} />
        <Button
          type="submit"
          text={saving ? "Saving..." : "Add Module"}
          appearance="normal"
          disabled={saving}
        />
      </form>
    </Modal>
  );
};
