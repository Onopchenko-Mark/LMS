"use client";

import Announce from "./components/Announce";
import AddAnnounceButton from "./components/AddAnnounceButton";
import { useCourseContext } from "@/app/manageCourses/CourseContext";
import { useState } from "react";
import EditAnnounceModal from "./components/EditAnnounceModal";
import { Announcement } from "@/schema/announcement.types";

const AnnouncementsPage = () => {
  const { course, fetchCourse } = useCourseContext();
  const cid = course ? course._id : "";
  const announcements = course ? course.announcements : [];

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState<boolean>(false);
  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<Announcement | null>(null);

  return (
    <>
      <AddAnnounceButton />
      <div className="flex flex-col h-fit w-full gap-4">
        {announcements
          .slice() // Create copy to avoid modifying the original array
          .reverse() // Reverse so newest announcements appear first
          .map((announcement: Announcement, index: number) => (
            <div key={index}>
              <Announce
                announcement={announcement}
                setEditModalOpen={(isOpen) => {
                  setSelectedAnnouncement(isOpen ? announcement : null);
                  setEditModalOpen(isOpen);
                }}
              />
            </div>
          ))}
      </div>

      {editModalOpen && selectedAnnouncement && (
        <EditAnnounceModal
          cid={cid}
          announcement={selectedAnnouncement} // Pass the correct announcement
          setEditModalOpen={setEditModalOpen}
          fetchCourse={fetchCourse}
        />
      )}
    </>
  );
};

export default AnnouncementsPage;
