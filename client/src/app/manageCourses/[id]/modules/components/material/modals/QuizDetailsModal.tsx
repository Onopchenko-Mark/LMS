"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Button from "@/components/Buttons/Button";
import Input from "@/components/Inputs/Input";
import Modal from "@/components/layouts/Modal";
import { useCourseContext } from "@/context/CourseContext";
import Quiz from "@/schema/quiz.types";
import api from "@/utils/axiosInstance";
import { toDueIso, toLocalInput } from "@/utils/dueDate";
import handleAxiosError from "@/utils/handleAxiosError";

type QuizDetailsModalProps = {
  closeModal: () => void;
  quiz?: Quiz; // edit this quiz; without it, create one in the current module and open its editor
  onSaved?: (quiz: Quiz) => void;
};

// Title, description, due date, weight and time limit; the questions live on the quiz page.
const QuizDetailsModal = ({ closeModal, quiz, onSaved }: QuizDetailsModalProps) => {
  const { course, currentModule } = useCourseContext();
  const router = useRouter();
  const [form, setForm] = useState({
    title: quiz?.title ?? "",
    description: quiz?.description ?? "",
    dueDate: toLocalInput(quiz?.dueDate),
    weight: String(quiz?.weight ?? 0),
    timeLimit: quiz?.timeLimit ? String(quiz.timeLimit) : "",
  });
  const [saving, setSaving] = useState(false);
  const dueChanged = form.dueDate !== toLocalInput(quiz?.dueDate);
  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const save = async () => {
    if (!course) return;
    const { dueDate, ...rest } = form;
    const body = {
      ...rest,
      // The due date only when changed: the input drops seconds.
      ...(dueChanged && { dueDate: toDueIso(dueDate) }),
      weight: Number(form.weight),
      timeLimit: form.timeLimit ? Number(form.timeLimit) : null,
    };
    setSaving(true);
    try {
      const base = `/courses/${course._id}/quizzes`;
      const { data } = quiz
        ? await api.patch<Quiz>(`${base}/${quiz._id}`, body)
        : await api.post<Quiz>(base, { ...body, moduleId: currentModule?._id });
      toast.success(quiz ? "Quiz updated" : "Quiz created; now add its questions");
      onSaved?.(data);
      closeModal();
      if (!quiz) router.push(`/manageCourses/${course._id}/quizzes/${data._id}`);
    } catch (error) {
      handleAxiosError(error);
      setSaving(false);
    }
  };

  return (
    <Modal
      title={quiz ? "Edit Quiz" : "Add Quiz"}
      closeModal={closeModal}
      footer={<Button text={quiz ? "Save" : "Add to Module"} disabled={saving} onClick={save} />}
    >
      <Input name="title" type="text" label="Quiz Title" value={form.title} onChange={set} required />
      <Input name="description" type="textarea" label="Quiz Description" value={form.description} onChange={set} />
      <Input
        name="dueDate"
        type="datetime-local"
        label="Due Date"
        description="Optional, in your local time"
        value={form.dueDate}
        onChange={set}
      />
      {form.dueDate && (
        <button type="button" className="label-sm text-lms-purple-500 self-start" onClick={() => setForm({ ...form, dueDate: "" })}>
          Clear due date
        </button>
      )}
      <Input
        name="weight"
        type="number"
        label="Weight"
        extendedLabel="Percentage of total course grade"
        min={0}
        max={100}
        step="any"
        value={form.weight}
        onChange={set}
      />
      <Input
        name="timeLimit"
        type="number"
        label="Time Limit"
        description="Minutes; leave empty for no limit"
        min={1}
        step={1}
        value={form.timeLimit}
        onChange={set}
      />
    </Modal>
  );
};

export default QuizDetailsModal;
