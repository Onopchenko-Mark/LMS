"use client";

import useFetchCourse from "@/hooks/useFetchCourse";
import { useParams } from "next/navigation";
import Announce from "./components/Announce";

const AnnouncementsPage = () => {
  const { id } = useParams<{ id: string }>();
  const course = useFetchCourse(id);
  const announcements = course ? course.announcements : [];

  return (
    <>
      {announcements.map((announcement, index) => (
        <Announce key={index} announcement={announcement} />
      ))}
    </>
  );
};

export default AnnouncementsPage;
