"use client";

import Announce from "./components/Announce";
import AddAnnounceButton from "./components/AddAnnounceButton";
import { useCourseContext } from "@/contexts/CourseContext";
import { useState } from "react";
import EditAnnounceModal from "./components/EditAnnounceModal";
import { Announcement } from "@/schema/announcement.types";

const AnnouncementsPage = () => {
  const { course, fetchCourse } = useCourseContext();
  const cid = course ? course._id : "";
  const announcements = course ? course.announcements : [];

  // Edit Modal
  const [editModalOpen, setEditModalOpen] = useState<boolean>(false);

  return (
    <>
      <AddAnnounceButton />
      <div className="flex flex-col h-fit w-full gap-4">
        {announcements.map((announcement: Announcement, index: number) => {
          return (
            <div key={index}>
              <Announce
                announcement={announcement}
                setEditModalOpen={setEditModalOpen}
              />
              {editModalOpen && (
                <EditAnnounceModal
                  cid={cid}
                  announcement={announcement}
                  setEditModalOpen={setEditModalOpen}
                  fetchCourse={fetchCourse}
                />
              )}
            </div>
          );
        })}
      </div>
    </>
  );
};

export default AnnouncementsPage;
