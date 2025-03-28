"use client";

import SearchBar from "@/components/Inputs/SearchBar";
import useFetchCourse from "@/hooks/useFetchCourse";
import { User } from "@/schema/user.types";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";

const MembersPage = () => {
  // students
  const { id } = useParams<{ id: string }>();
  const course = useFetchCourse(id);
  const students = course ? course.students : [];

  // chevron
  const [chevronDown, setChevronDown] = useState<boolean>(true);

  const toggleChevron = () => {
    setChevronDown(!chevronDown);
  };

  // search
  const [search, setSearch] = useState<string>("");
  const [bufferSearch, setBufferSearch] = useState<string>("");

  const filterStudents = (student: User, target: string): boolean => {
    const { username, email } = student;

    return (
      username.toLowerCase().includes(target.toLowerCase()) ||
      email.toLowerCase().includes(target.toLowerCase())
    );
  };

  return (
    <div className="flex flex-col h-fit w-full gap-0 relative">
      <div className="w-full h-fit flex justify-between px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md">
        {/* TITLE */}
        <div className="flex gap-4 w-full justify-start items-center">
          <h3>Students</h3>
        </div>

        {/* TOGGLE */}
        {chevronDown ? (
          <ChevronDown
            color="var(--black-200)"
            size={28}
            onClick={toggleChevron}
          />
        ) : (
          <ChevronUp
            color="var(--black-200)"
            size={28}
            onClick={toggleChevron}
          />
        )}
      </div>

      {
        /* INFO SECTION */
        chevronDown ? (
          <>
            <div className="w-full flex flex-col gap-8 px-8 py-4 bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
              <SearchBar
                placeholder="Search for the Student Name or Email"
                value={bufferSearch}
                onChange={(e) => setBufferSearch(e.target.value)}
                onClick={() => setSearch(bufferSearch)}
              />

              <table className="flex flex-col w-full gap-4">
                <thead>
                  <tr className="w-full grid grid-cols-2 items-center">
                    <th className="label-bold">Username</th>
                    <th className="label-bold">Email</th>
                  </tr>
                </thead>
                <tbody className="flex flex-col w-full gap-4">
                  <div className="h-[1px] w-full bg-lms-black-100"></div>
                  {students
                    .filter((student) => filterStudents(student, search))
                    .map((student, index) => {
                      return <StudentItem key={index} student={student} />;
                    })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <></>
        )
      }
    </div>
  );
};

export default MembersPage;

const StudentItem = ({ student }: { student: User }) => {
  return (
    <tr className="w-full grid grid-cols-2 items-center">
      <td className="label">{student.username}</td>
      <td className="label">{student.email}</td>
    </tr>
  );
};
