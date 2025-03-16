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
      <div className="flex flex-col h-fit w-full gap-4">
        {announcements.map((announcement, index) => (
          <Announce key={index} announcement={announcement} />
        ))}
      </div>
    </>
  );
};

export default AnnouncementsPage;
