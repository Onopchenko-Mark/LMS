"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import Assignment from "@/schema/assignment.types";
import StoredFile from "@/schema/file.types";
import Grade from "@/schema/grade.types";
import api from "@/utils/axiosInstance";
import { isPastDue, formatDateTime as when } from "@/utils/dueDate";
import { isGraded, markError, SubmissionRow, submitted } from "@/utils/grading";
import handleAxiosError from "@/utils/handleAxiosError";
import Button from "@/components/Buttons/Button";
import FileChips from "@/components/Files/FileChips";
import FileUpload from "@/components/Inputs/FileUpload";
import Input from "@/components/Inputs/Input";
import Modal from "@/components/layouts/Modal";

const MAX_FILES = 5; // per request, as the server accepts
const NO_SUBMISSION = "0".repeat(24); // a well-formed id that matches nothing: the server creates the submission

type GradeModalProps = {
  courseId: string;
  assignment: Assignment;
  row: SubmissionRow;
  onClose: () => void;
  onSaved: (grade: Grade) => void;
  onView: (file: StoredFile) => void;
};

// Mark, feedback comment (replaces the previous ones) and feedback files (added; a file with the
// name of an existing one replaces it) for one student. A student with no submission needs a mark;
// clearing the mark of a graded submission removes it.
const GradeModal = ({ courseId, assignment, row: { student, submission }, onClose, onSaved, onView }: GradeModalProps) => {
  const [mark, setMark] = useState(submission && submission.mark !== -1 ? String(submission.mark) : "");
  const [comment, setComment] = useState(submission?.feedbackComments.map((c) => c.comment).join("\n\n") ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const error = markError(mark, assignment.total);
  const work = submitted(submission);
  const clearing = isGraded(submission) && !mark.trim(); // saving removes the mark: ungraded again

  const save = async () => {
    if (files.length > MAX_FILES) return toast.error(`You can upload up to ${MAX_FILES} files at a time.`);
    const form = new FormData();
    if (mark.trim() || clearing) form.append("mark", mark.trim()); // "" removes the mark
    form.append("feedbackComments", comment);
    files.forEach((file) => form.append("files", file));
    setSaving(true);
    try {
      const path = `/assignments/grades/${courseId}/${assignment._id}/${submission?._id ?? NO_SUBMISSION}/${student._id}`;
      const { data } = await api.patch<Grade>(path, form, { headers: { "Content-Type": "multipart/form-data" } });
      onSaved(data);
      toast.success(clearing ? `Removed the mark for ${student.username}` : `Saved the grade for ${student.username}`);
      onClose();
    } catch (err) {
      handleAxiosError(err);
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Grade ${student.username}`}
      closeModal={onClose}
      footer={<Button text={saving ? "Saving..." : "Save"} onClick={save} disabled={saving || !!error || (!submission && !mark.trim())} />}
    >
      {work ? (
        <>
          <p className="label-sm">
            Submitted {when(work.submissionDate)}
            {work.late && <span className="text-red-500"> (late)</span>}
          </p>
          {work.submissionComments && <p className="label-sm whitespace-pre-wrap">{work.submissionComments}</p>}
          <FileChips files={work.submissionFiles} onView={onView} />
        </>
      ) : (
        <p className={`label-sm ${isPastDue(assignment.dueDate) ? "text-red-500" : ""}`}>
          {isPastDue(assignment.dueDate) ? "Missing: this student" : "This student"} has not submitted.
        </p>
      )}
      <Input
        type="number"
        name="mark"
        label={`Mark (out of ${assignment.total})`}
        min={0}
        max={assignment.total}
        step="any"
        placeholder="Ungraded"
        value={mark}
        onChange={(e) => setMark(e.target.value)}
      />
      {error && <p className="label-sm text-red-500">{error}</p>}
      {clearing && <p className="label-sm text-lms-black-300">Saving removes the mark; the student can resubmit.</p>}
      <Input type="textarea" name="feedback" label="Feedback" extendedLabel="optional" rows={4} value={comment} onChange={(e) => setComment(e.target.value)} />
      {!!submission?.feedbackFiles.length && <FileChips files={submission.feedbackFiles} onView={onView} />}
      <FileUpload files={files} setFiles={setFiles} maxFiles={MAX_FILES} />
    </Modal>
  );
};

export default GradeModal;
