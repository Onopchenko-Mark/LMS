"use client";

import Announce from "./components/Announce";
import AddAnnounceButton from "./components/AddAnnounceButton";
import { useCourseContext } from "@/context/CourseContext";
import { useState } from "react";
import EditAnnounceModal from "./components/EditAnnounceModal";
import { Announcement } from "@/schema/announcement.types";
import EmptyState from "@/components/EmptyState";

const AnnouncementsPage = () => {
  const { course, fetchCourse } = useCourseContext();
  const cid = course ? course._id : "";
  const announcements = course ? course.announcements : [];

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState<boolean>(false);
  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<Announcement | null>(null);

  return (
    <div className="flex flex-col h-fit w-full gap-4">
      <AddAnnounceButton />
      {!announcements.length && (
        <EmptyState
          art="eggs"
          title="No announcements yet"
          text="Tell everyone in the course about a schedule change, a reminder or new material. Select New Announcement to post the first one."
        />
      )}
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

      {editModalOpen && selectedAnnouncement && (
        <EditAnnounceModal
          cid={cid}
          announcement={selectedAnnouncement} // Pass the correct announcement
          setEditModalOpen={setEditModalOpen}
          fetchCourse={fetchCourse}
        />
      )}
    </div>
  );
};

export default AnnouncementsPage;
