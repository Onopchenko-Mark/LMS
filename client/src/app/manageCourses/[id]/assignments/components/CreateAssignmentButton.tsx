"use client";

import { FormEvent, useState } from "react";
import Input from "@/components/Inputs/Input";
import FileUpload, { MAX_UPLOAD_FILES } from "@/components/Inputs/FileUpload";
import Button from "@/components/Buttons/Button";
import { Plus } from "lucide-react";
import handleAxiosError from "@/utils/handleAxiosError";
import { useParams } from "next/navigation";
import toast from "react-hot-toast";
import { useCourseContext } from "@/context/CourseContext";
import { addAssignmentToCourse } from "../../../services/assignmentService";
import { toDueIso } from "@/utils/dueDate";
import Modal from "@/components/layouts/Modal";

const AddAssignmentButton = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleAddModule = () => {
    setIsModalOpen(true);
  };

  return (
    <>
      {isModalOpen && <AddAssignmentModal setIsModalOpen={setIsModalOpen} />}
      <div
        className="outline outline-2 outline-lms-purple-500 w-full h-fit rounded-md p-8 flex justify-between items-center cursor-pointer"
        onClick={() => handleAddModule()}
      >
        <h3 className="text-lms-purple-500">New Assignment</h3>
        <Plus size={48} color="var(--purple-500)" />
      </div>
    </>
  );
};

export default AddAssignmentButton;

type AddAssignmentModalProps = {
  setIsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

const AddAssignmentModal = ({ setIsModalOpen }: AddAssignmentModalProps) => {
  const { id } = useParams<{ id: string }>();

  const { fetchCourse } = useCourseContext();

  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [total, setTotal] = useState<number>(0);
  const [weight, setWeight] = useState<string>("0");
  const [dueDate, setDueDate] = useState<string>("");

  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (files.length > MAX_UPLOAD_FILES)
      return toast.error(`You can upload up to ${MAX_UPLOAD_FILES} files at a time.`);
    if (saving) return;
    setSaving(true);

    try {
      const addedTitle = await addAssignmentToCourse(
        id,
        title,
        description,
        total,
        Number(weight),
        toDueIso(dueDate),
        files
      );

      toast.success(`Assignment ${addedTitle} added successfully!`);
      fetchCourse(id);
      setIsModalOpen(false);
    } catch (error) {
      handleAxiosError(error);
      setSaving(false);
    }
  };

  return (
    <Modal title="New Assignment" closeModal={() => setIsModalOpen(false)}>
      <form
        className="w-full h-fit flex flex-col gap-4 items-center"
        onSubmit={handleSubmit}
      >
        <Input
          name="title"
          type="text"
          label="Assignment Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <Input
          name="description"
          type="textarea"
          label="Assignment Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Input
          name={"total"}
          label={"Points"}
          description="Total points for this assignment"
          type="number"
          min={0}
          value={total.toString()}
          onChange={(e) =>
            setTotal(e.target.value ? parseInt(e.target.value) : 0)
          }
          required
        />
        <Input
          name={"weight"}
          label={"Weight"}
          extendedLabel="Percentage of total course grade"
          min={0}
          max={100}
          step="any"
          type="number"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
        />
        <Input
          name={"due-date"}
          label={"Due Date"}
          description="Optional, in your local time"
          type="datetime-local"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
        {dueDate && (
          <button type="button" className="label-sm text-lms-purple-500 self-start" onClick={() => setDueDate("")}>
            Clear due date
          </button>
        )}
        <FileUpload files={files} setFiles={setFiles} maxFiles={MAX_UPLOAD_FILES} />
        <Button
          type="submit"
          text={saving ? "Saving..." : "Add Assignment"}
          appearance="normal"
          disabled={saving}
        />
      </form>
    </Modal>
  );
};
