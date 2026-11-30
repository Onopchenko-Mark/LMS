"use client";

import SearchBar from "@/components/Inputs/SearchBar";
import Table, { Column } from "@/components/Table";
import { useCourseContext } from "@/context/CourseContext";
import { User } from "@/schema/user.types";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

const COLUMNS: Column<User>[] = [
  { header: "Username", cell: (user) => user.username },
  { header: "Email", cell: (user) => user.email },
];

const MembersPage = () => {
  const { course } = useCourseContext();
  const [open, setOpen] = useState(true);
  const [search, setSearch] = useState("");
  const [bufferSearch, setBufferSearch] = useState("");

  const target = search.toLowerCase();
  const students = (course?.students ?? []).filter(({ username, email }) =>
    [username, email].some((field) => field.toLowerCase().includes(target))
  );
  const Chevron = open ? ChevronDown : ChevronUp;

  return (
    <div className="flex flex-col h-fit w-full gap-0 relative">
      <div className="w-full h-fit flex justify-between px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md">
        <h3>Students</h3>
        <Chevron color="var(--black-200)" size={28} onClick={() => setOpen(!open)} />
      </div>

      {open && (
        <div className="w-full flex flex-col gap-8 px-8 py-4 bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
          <SearchBar
            placeholder="Search for the Student Name or Email"
            value={bufferSearch}
            onChange={(e) => setBufferSearch(e.target.value)}
            onClick={() => setSearch(bufferSearch)}
          />
          <Table
            columns={COLUMNS}
            rows={students}
            rowKey={(user) => user._id}
            empty={search ? "No students match your search" : "No students yet"}
          />
        </div>
      )}
    </div>
  );
};

export default MembersPage;
