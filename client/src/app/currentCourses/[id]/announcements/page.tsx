"use client";
import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useCourseContext } from "@/app/currentCourses/CourseContext";
import { Announcement } from "@/schema/announcement.types";
import { convertTime } from "@/utils/timeConverter";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";

const AnnouncementsPage = () => {
  // Get the current course from context
  const { course } = useCourseContext();
  // Track which announcements are expanded/collapsed
  const [expandedAnnouncements, setExpandedAnnouncements] = useState<{
    [key: string]: boolean;
  }>({});

  // Toggle announcement expansion state
  const toggleAnnouncement = (announcementId: string) => {
    setExpandedAnnouncements((prev) => ({
      ...prev,
      [announcementId]: !prev[announcementId],
    }));
  };

  // Loading state
  if (!course) {
    return (
      <LoadingSpinner
        text={"Loading announcements..."}
        className="w-full flex items-center justify-center flex-col gap-4 py-8"
      />
    );
  }

  // Show message when no announcements are available
  if (!course.announcements || course.announcements.length === 0) {
    return (
      <div className="w-full flex items-center justify-center py-8">
        <div className="text-center">
          <h3 className="text-lg text-lms-purple-600 mb-2">
            No announcements yet
          </h3>
          <p className="text-gray-500">Check back soon for course updates</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 w-full">
      {course.announcements
        .slice() // Create copy to avoid modifying the original array
        .reverse() // Reverse so newest announcements appear first
        .map((announcement: Announcement) => (
          <div
            key={announcement._id}
            className="flex flex-col h-fit w-full gap-0 relative"
          >
            {/* Announcement Header - Shows title and expand/collapse button */}
            <div className="w-full h-fit flex justify-between px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md">
              <div className="flex gap-4 w-full justify-start items-center">
                <h3>{announcement.title}</h3>
              </div>
              <div className="flex items-center">
                {expandedAnnouncements[announcement._id] ? (
                  <ChevronDown
                    color="var(--black-200)"
                    size={28}
                    onClick={() => toggleAnnouncement(announcement._id)}
                    className="cursor-pointer"
                  />
                ) : (
                  <ChevronUp
                    color="var(--black-200)"
                    size={28}
                    onClick={() => toggleAnnouncement(announcement._id)}
                    className="cursor-pointer"
                  />
                )}
              </div>
            </div>

            {/* Announcement Content - Shows content and metadata when expanded */}
            {expandedAnnouncements[announcement._id] && (
              <div className="w-full flex flex-col gap-4 px-8 py-4 bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
                <div className="label-sm w-full">{announcement.content}</div>
                <div className="label-sm w-fit ml-auto">
                  {convertTime(announcement.createdAt)} <br />
                  {announcement.postedBy}
                </div>
              </div>
            )}
          </div>
        ))}
    </div>
  );
};

export default AnnouncementsPage;
