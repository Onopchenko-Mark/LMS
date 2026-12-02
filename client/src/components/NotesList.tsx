"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Button from "@/components/Buttons/Button";
import Input from "@/components/Inputs/Input";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Modal from "@/components/layouts/Modal";
import Table, { Column } from "@/components/Table";
import EmptyState from "@/components/EmptyState";
import { useCourseContext } from "@/context/CourseContext";
import { Note } from "@/schema/note.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";

const action = "label-sm text-lms-purple-500 button-hover-effect";
// The editor may save an empty title; it must still render something to click
const label = (note: Note) => note.title || "Untitled note";

// The caller's private notes in this course (both course views): create one and open it in the
// editor, rename one, or delete one after a confirmation.
const NotesList = () => {
  const router = useRouter();
  const { course } = useCourseContext();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [title, setTitle] = useState("");
  const [renaming, setRenaming] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState<Note | null>(null);
  const courseId = course?._id;

  useEffect(() => {
    if (courseId) api.get(`/courses/${courseId}/notes`).then(({ data }) => setNotes(data), handleAxiosError);
  }, [courseId]);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const { data } = await api.post(`/courses/${courseId}/notes`, { title });
      router.push(`/textEditor/${data._id}`);
    } catch (error) {
      handleAxiosError(error);
    }
  };
  const rename = async (event: FormEvent) => {
    event.preventDefault();
    if (!renaming) return;
    try {
      const { data } = await api.patch(`/notes/${renaming._id}`, { title: renaming.title });
      setNotes((list) => list && list.map((n) => (n._id === data._id ? data : n)));
      setRenaming(null);
    } catch (error) {
      handleAxiosError(error);
    }
  };
  const remove = async (note: Note) => {
    try {
      await api.delete(`/notes/${note._id}`);
      setNotes((list) => list && list.filter((n) => n._id !== note._id));
      toast.success(`Deleted ${label(note)}`);
    } catch (error) {
      handleAxiosError(error);
    }
    setDeleting(null);
  };

  const columns: Column<Note>[] = [
    { header: "Title", cell: (note) => <Link href={`/textEditor/${note._id}`} className="label-bold text-lms-purple-600 hover:underline">{label(note)}</Link> },
    { header: "Last edited", cell: (note) => new Date(note.updatedAt).toLocaleString() },
    {
      header: "",
      cell: (note) => (
        <span className="flex gap-4">
          <button type="button" className={action} onClick={() => setRenaming(note)}>Rename</button>
          <button type="button" className={action} onClick={() => setDeleting(note)}>Delete</button>
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col h-fit w-full gap-6">
      {renaming && (
        <Modal title="Rename note" closeModal={() => setRenaming(null)}>
          <form onSubmit={rename} className="flex flex-col items-center gap-6">
            <Input type="text" name="renameTitle" label="Title" value={renaming.title} maxLength={200} required
              onChange={(e) => setRenaming({ ...renaming, title: e.target.value })} />
            <Button type="submit" text="Save" />
          </form>
        </Modal>
      )}
      {deleting && (
        <Modal title="Delete note?" closeModal={() => setDeleting(null)} footer={<Button text="Delete" onClick={() => remove(deleting)} />}>
          <p className="label text-center">
            <span className="label-bold">{label(deleting)}</span> will be deleted for good.
          </p>
        </Modal>
      )}
      <form onSubmit={create} className="flex gap-4 items-end">
        <Input type="text" name="newTitle" label="New note" placeholder="Untitled note" value={title} maxLength={200}
          onChange={(e) => setTitle(e.target.value)} />
        <Button type="submit" text="Create" />
      </form>
      <p className="label-sm">Only you can see your notes. They are deleted with the course.</p>
      {!notes ? (
        <LoadingSpinner text="Loading notes..." className="flex flex-col items-center gap-2 py-4" />
      ) : notes.length ? (
        <Table columns={columns} rows={notes} rowKey={(note) => note._id} />
      ) : (
        <EmptyState
          art="feather"
          title="No notes yet"
          text="Keep your own notes for this course: lecture summaries, questions for office hours, things to revise. Name one above and select Create."
        />
      )}
    </div>
  );
};

export default NotesList;
