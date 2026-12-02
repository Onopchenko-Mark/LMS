"use client";

import { FormEvent, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import toast from "react-hot-toast";
import Button from "@/components/Buttons/Button";
import Input from "@/components/Inputs/Input";
import SearchBar from "@/components/Inputs/SearchBar";
import Modal from "@/components/layouts/Modal";
import Table, { Column } from "@/components/Table";
import { useCourseContext } from "@/context/CourseContext";
import { Course } from "@/schema/course.types";
import { User } from "@/schema/user.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";

type MemberRole = "student" | "ta";
const ROLES = [
  { value: "student", label: "Student" },
  { value: "ta", label: "TA" },
];

const HINTS = {
  Students: "Add students by email above. Once a public course is published, anyone can also join it from Explore.",
  TAs: "Add a TA by email above. TAs grade submissions, release marks and post announcements.",
};

// Instructor only (the layout sends TAs elsewhere): students and TAs, added by email and
// removed after a confirmation. A removed student's submissions stay in the gradebook.
const MembersPage = () => {
  const { course, setCourse } = useCourseContext();
  const [search, setSearch] = useState("");
  const [bufferSearch, setBufferSearch] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<MemberRole>("student");
  const [removing, setRemoving] = useState<User | null>(null);
  if (!course) return null;

  // Both routes answer with the staff course view; only its member lists are taken.
  const update = async (request: Promise<{ data: Course }>, message: string) => {
    try {
      const { data } = await request;
      setCourse((prev) => prev && { ...prev, students: data.students, tas: data.tas });
      toast.success(message);
      return true;
    } catch (error) {
      handleAxiosError(error);
      return false;
    }
  };
  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (await update(api.post(`/courses/${course._id}/members`, { email, role }), `Added ${email}`)) setEmail("");
  };
  const remove = async ({ _id, username }: User) => {
    await update(api.delete(`/courses/${course._id}/members/${_id}`), `Removed ${username}`);
    setRemoving(null);
  };

  const target = search.toLowerCase();
  const matching = (users: User[] = []) =>
    users.filter(({ username, email }) => [username, email].some((field) => (field ?? "").toLowerCase().includes(target)));
  const columns: Column<User>[] = [
    { header: "Username", cell: (user) => user.username },
    { header: "Email", cell: (user) => user.email ?? "" },
    {
      header: "",
      cell: (user) => (
        <button type="button" className="label-sm text-lms-purple-500 button-hover-effect" onClick={() => setRemoving(user)}>
          Remove
        </button>
      ),
    },
  ];

  return (
    <div className="flex flex-col h-fit w-full gap-6">
      {removing && (
        <Modal title="Remove member?" closeModal={() => setRemoving(null)} footer={<Button text="Remove" onClick={() => remove(removing)} />}>
          <p className="label text-center">
            <span className="label-bold">{removing.username}</span> will lose access to {course.title}. Any submissions
            stay in the gradebook.
          </p>
        </Modal>
      )}
      <form onSubmit={add} className="flex gap-4 items-end">
        <Input type="text" name="email" label="Add by email" placeholder="name@example.com" value={email}
          onChange={(e) => setEmail(e.target.value)} required />
        <Input type="select" name="role" label="Role" options={ROLES} value={role}
          onChange={(e) => setRole(e.target.value as MemberRole)} />
        <Button type="submit" text="Add" />
      </form>
      <SearchBar
        placeholder="Search for a member's name or email"
        value={bufferSearch}
        onChange={(e) => setBufferSearch(e.target.value)}
        onClick={() => setSearch(bufferSearch)}
      />
      {([["Students", course.students], ["TAs", course.tas]] as const).map(([title, users]) => (
        <MemberSection key={title} title={title}>
          <Table columns={columns} rows={matching(users)} rowKey={(user) => user._id}
            empty={search ? `No ${title === "TAs" ? title : "students"} match "${search}"` : `No ${title === "TAs" ? title : "students"} yet`}
            emptyHint={search ? "Search by a username or an email address." : HINTS[title]} />
        </MemberSection>
      ))}
    </div>
  );
};

export default MembersPage;

const MemberSection = ({ title, children }: { title: string; children: React.ReactNode }) => {
  const [open, setOpen] = useState(true);
  const Chevron = open ? ChevronDown : ChevronUp;
  return (
    <section className="flex flex-col h-fit w-full gap-0 relative">
      <div className="w-full h-fit flex justify-between px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md">
        <h3>{title}</h3>
        <Chevron color="var(--black-200)" size={28} onClick={() => setOpen(!open)} />
      </div>
      {open && <div className="w-full px-8 py-4 bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">{children}</div>}
    </section>
  );
};
