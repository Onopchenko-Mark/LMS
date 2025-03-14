"use client";
import NavElement, { NavElementProps } from "@/components/NavElement";
import {
  BookText as ModulesIcon,
  Bird as AnnouncementsIcon,
  ClipboardList as AssignmentIcon,
  PersonStanding as MemberIcon,
} from "lucide-react";
import { useState } from "react";
import Members from "./Members";
import Module from "./Module";
import useFetchCourse from "@/hooks/useFetchCourse";
import { Course } from "@/schema/course.types";
import Announce from "./Announce";
import TextArea from "@/components/Inputs/TextArea";

const NavElements: Record<string, NavElementProps> = {
  modules: {
    label: "Modules",
    Icon: ModulesIcon,
    active: false,
    url: "/",
  },
  announcements: {
    label: "Announcements",
    Icon: AnnouncementsIcon,
    active: false,
    url: "/",
  },
  classwork: {
    label: "Classwork",
    Icon: AssignmentIcon,
    active: false,
    url: "/",
  },
  members: {
    label: "Members",
    Icon: MemberIcon,
    active: false,
    url: "/",
  },
} as const;

type CourseNavProps = {
  id: string;
};

const CourseNav: React.FC<CourseNavProps> = ({ id }) => {
  const [selected, setSelected] = useState<keyof typeof NavElements>("modules");

  const course: Course | null = useFetchCourse(id);

  // const [modalOpen, setModalOpen] = useState<boolean>(false);

  return (
    <>
      <div className="flex flex-col gap-6 items-start w-full">
        {Object.entries(NavElements).map(([name, info], index) => (
          <NavElement
            key={index}
            label={info.label}
            Icon={info.Icon}
            active={selected === name}
            url={`/manageCourses/${id}/${info.url}`}
            onClick={() => setSelected(name as keyof typeof NavElements)}
          />
        ))}
      </div>
      {selected === "modules" ? (
        /* Course Modules */
        /* TODO: uncomment once the API is integrated */
        /* <div className="flex flex-col h-fit w-full justify-start gap-8">
            {course?.modules.map((module, index) => (
              <Module key={index} index={index + 1} module={module} />
            ))}
          </div> */
        <Module
          index={1}
          module={{
            title: "Introduction to the Course",
            description: "This is the first module of the course.",
            materials: [
              {
                title: "Introduction to the Course",
                type: "file",
                url: "https://www.youtube.com/watch?v=7sDY4m8KNLc",
              },
            ],
          }}
        />
      ) : selected === "announcements" ? (
        course == null ? (
          <></>
        ) : (
          <div className="flex-col">
            {/* Create Announcement */}
            <div
              className="flex flex-col h-fit w-fit gap-0 relative mb-6"
              onClick={() => setModalOpen(true)}
            >
              <div className="w-full h-fit flex justify-between px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md hover-effect">
                <div className="flex gap-4 w-full justify-start items-center">
                  <h5>Create Announcement</h5>
                </div>
              </div>
            </div>

            {/* Create Announcement Modal */}
            {/* {modalOpen && (
              <div className="fixed inset-0 backdrop-blur-sm justify-center items-center gap-2.5 inline-flex z-50 py-12">
                <div className="px-24 w-[40vw] max-h-[80vh] py-12 bg-white rounded-2xl flex-col justify-start gap-12 inline-flex overflow-y-scroll relative no-scrollbar">
                  <TextArea label={"Title"} name={"title"} />
                </div>
              </div>
            )} */}

            {/* TODO: uncomment once the API is integrated */}
            {/* {course.announcements.map((announcement, index) => (
              <div key={index}>
                <Announce announcement={announcement} />
              </div>
            ))} */}
            <Announce
              announcement={{
                title: "abc",
                description: "The quick brown fox jumps over the lazy dog.",
                createdAt: "2015-01-29",
                author: {
                  username: "alex",
                  email: "alex@gmail.com",
                  about: "abc",
                },
              }}
            />
          </div>
        )
      ) : selected === "classwork" ? (
        <></>
      ) : selected === "members" ? (
        <Members students={course ? course.students : []} />
      ) : (
        <></>
      )}
    </>
  );
};

export default CourseNav;
