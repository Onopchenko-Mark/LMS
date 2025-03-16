"use client";

import useFetchCourse from "@/hooks/useFetchCourse";
import { useParams } from "next/navigation";
import Announce from "./components/Announce";
import AddAnnounceButton from "./components/AddAnnounceButton";

const AnnouncementsPage = () => {
  const { id } = useParams<{ id: string }>();
  const course = useFetchCourse(id);
  const announcements = course ? course.announcements : [];

  return (
    <>
      <AddAnnounceButton />

      {announcements.map((announcement, index) => {
        console.log(announcement);
        return (
          <div key={index}>
            <Announce announcement={announcement} />
          </div>
        );
      })}
    </>
  );
};

export default AnnouncementsPage;
