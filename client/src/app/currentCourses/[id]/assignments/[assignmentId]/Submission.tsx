"use client";

import { useCallback, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import { useCourseContext } from "@/context/CourseContext";
import Assignment from "@/schema/assignment.types";
import StoredFile from "@/schema/file.types";
import { OwnSubmission } from "@/schema/grade.types";
import api from "@/utils/axiosInstance";
import { formatDateTime as when } from "@/utils/dueDate";
import handleAxiosError from "@/utils/handleAxiosError";
import relativeDue from "@/utils/relativeDue";
import { handedIn, isPastDue, submissionStatus, SubmissionStatus } from "@/utils/submissionStatus";
import Button from "@/components/Buttons/Button";
import FileChips from "@/components/Files/FileChips";
import FileUpload from "@/components/Inputs/FileUpload";
import Input from "@/components/Inputs/Input";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";

const STATUS_STYLES: Record<SubmissionStatus, string> = {
  "Not submitted": "bg-lms-black-100 text-lms-black-600",
  Submitted: "bg-green-100 text-green-700",
  "Submitted late": "bg-amber-100 text-amber-800",
  Graded: "bg-purple-100 text-lms-purple-600",
};
const OVERDUE_STYLE = "bg-red-100 text-red-700";
const MAX_FILES = 5; // per request, as the server accepts
const MULTIPART = { headers: { "Content-Type": "multipart/form-data" } };

type SubmissionProps = {
  courseId: string;
  assignment: Assignment;
  onView: (file: StoredFile) => void;
};

// The student's own submission: a submit or resubmit form (added files, the comment replaced)
// until it is graded (locked), then the mark once the assignment is released. Released feedback is
// shown with or without a mark. None yet is a 404, not an error; a Grade with no files or comment
// (graded without submitting, or every file removed) reads as not submitted.
const Submission = ({ courseId, assignment, onView }: SubmissionProps) => {
  const base = `/assignments/submit/${courseId}/${assignment._id}`;
  const [submission, setSubmission] = useState<OwnSubmission | null>(null);
  const [loading, setLoading] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const { refreshDeadlines } = useCourseContext();

  const show = useCallback((data: OwnSubmission) => {
    setSubmission(data);
    setComment(data.submissionComments);
    setFiles([]);
  }, []);

  const load = useCallback(
    () =>
      api
        .get<OwnSubmission>(base)
        .then(({ data }) => show(data))
        .catch((error) => {
          if (!isAxiosError(error) || error.response?.status !== 404) handleAxiosError(error);
        }),
    [base, show],
  );
  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  // A 409 means the page is stale (graded meanwhile, or submitted in another tab): reload it.
  const fail = (error: unknown) => {
    handleAxiosError(error);
    if (isAxiosError(error) && error.response?.status === 409) load();
  };

  const status = submissionStatus(submission);
  const graded = status === "Graded" ? submission : null;
  const locked = !!submission?.locked;
  const work = handedIn(submission) ? submission : null;
  const overdue = !work && !locked && isPastDue(assignment.dueDate);
  const turnsLate = !!work && !work.late && isPastDue(assignment.dueDate);
  // Released feedback (the server leaves it out until release), with or without a mark.
  const feedbackComments = submission?.feedbackComments ?? [];
  const feedbackFiles = submission?.feedbackFiles ?? [];
  const feedback = (feedbackComments.length > 0 || feedbackFiles.length > 0) && (
    <>
      {feedbackComments.map(({ _id, comment, date }) => (
        <p key={_id} className="label-sm whitespace-pre-wrap">
          {comment} <span className="text-lms-black-300">({when(date)})</span>
        </p>
      ))}
      {!!feedbackFiles.length && <FileChips files={feedbackFiles} onView={onView} />}
    </>
  );
  const changed = files.length > 0 || comment !== (submission?.submissionComments ?? "");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (files.length > MAX_FILES) return toast.error(`You can upload up to ${MAX_FILES} files at a time.`);
    const form = new FormData();
    form.append("submissionComments", comment);
    files.forEach((file) => form.append("files", file));
    setSaving(true);
    try {
      const { data } = submission
        ? await api.patch<OwnSubmission>(`${base}/${submission._id}`, form, MULTIPART)
        : await api.post<OwnSubmission>(base, form, MULTIPART);
      show(data);
      refreshDeadlines();
      toast.success(work ? "Submission updated" : "Assignment submitted");
    } catch (error) {
      fail(error);
    }
    setSaving(false);
  };

  const removeFile = async (file: StoredFile) => {
    if (!submission || !window.confirm(`Remove ${file.filename} from your submission?`)) return;
    try {
      await api.delete(`${base}/${submission._id}/${file._id}`);
      setSubmission((s) => s && { ...s, submissionFiles: s.submissionFiles.filter(({ _id }) => _id !== file._id) });
      refreshDeadlines(); // the last file gone with no comment leaves nothing handed in
    } catch (error) {
      fail(error);
    }
  };

  if (loading)
    return <LoadingSpinner text="Loading your submission..." className="w-full flex items-center justify-center flex-col gap-4 py-8" />;

  return (
    <section className="w-full flex flex-col gap-4 px-8 py-6 rounded-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium">
      <div className="flex justify-between items-center gap-4">
        <h3>Your submission</h3>
        <span className={`label-sm px-3 py-1 rounded-full ${overdue ? OVERDUE_STYLE : STATUS_STYLES[status]}`}>{status}</span>
      </div>
      {overdue && (
        <p className="label-sm text-red-500">
          This assignment is {relativeDue(assignment.dueDate)}. You can still submit it, but it will be marked late.
        </p>
      )}
      {work && (
        <>
          <p className="label-sm">
            Submitted {when(work.submissionDate)}
            {work.late && <span className="text-red-500"> (late)</span>}
          </p>
          {!!work.submissionFiles.length && (
            <FileChips files={work.submissionFiles} onView={onView} onRemove={locked ? undefined : removeFile} />
          )}
        </>
      )}

      {graded ? (
        <div className="flex flex-col gap-3 pt-4 border-t border-white/50">
          {graded.submissionComments && <p className="label-sm whitespace-pre-wrap">{graded.submissionComments}</p>}
          <p className="label-bold">
            Mark: {graded.mark} / {assignment.total}
          </p>
          {feedback}
        </div>
      ) : (
        <>
          {feedback && (
            <div className="flex flex-col gap-3 pt-4 border-t border-white/50">
              <p className="label-bold">Feedback</p>
              {feedback}
            </div>
          )}
          {locked ? (
            <p className="label-sm text-lms-black-300 pt-4 border-t border-white/50">
              {work ? "Your submission is being graded." : "You did not hand in work for this assignment."} Your mark and
              feedback will appear here once they are released.
            </p>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-4">
              <FileUpload files={files} setFiles={setFiles} maxFiles={MAX_FILES} />
              {work && (
                <p className="label-sm text-lms-black-300">
                  New files are added to your submission; one with the same name as a current file replaces it (up to 10 files, 25 MB in total).
                </p>
              )}
              <Input
                type="textarea"
                name="submissionComments"
                label="Comment"
                extendedLabel="optional"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              {turnsLate && <p className="label-sm text-red-500">The due date has passed: resubmitting will mark your submission late.</p>}
              <Button type="submit" text={saving ? "Saving..." : work ? "Resubmit" : "Submit"} disabled={!changed || saving} />
            </form>
          )}
        </>
      )}
    </section>
  );
};

export default Submission;
