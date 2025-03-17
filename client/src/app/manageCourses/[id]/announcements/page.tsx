"use client";

import Announce from "./components/Announce";
import AddAnnounceButton from "./components/AddAnnounceButton";
import { useCourseContext } from "@/contexts/CourseContext";

const AnnouncementsPage = () => {
  const { course } = useCourseContext();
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
