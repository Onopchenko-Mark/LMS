"use client";
import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useCourseContext } from "@/context/CourseContext";
import { Announcement } from "@/schema/announcement.types";
import { formatDateTime } from "@/utils/dueDate";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import EmptyState from "@/components/EmptyState";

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
      <EmptyState
        art="eggs"
        title="No announcements yet"
        text="News from your instructor and TAs shows up here: schedule changes, reminders and released marks."
      />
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
              <div className="flex gap-4 w-full min-w-0 justify-start items-center">
                <h3 className="min-w-0">{announcement.title}</h3>
              </div>
              <div className="flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => toggleAnnouncement(announcement._id)}
                  aria-expanded={!!expandedAnnouncements[announcement._id]}
                  aria-label={announcement.title}
                  className="rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-lms-purple-500"
                >
                  {expandedAnnouncements[announcement._id] ? (
                    <ChevronDown aria-hidden color="var(--black-200)" size={28} />
                  ) : (
                    <ChevronUp aria-hidden color="var(--black-200)" size={28} />
                  )}
                </button>
              </div>
            </div>

            {/* Announcement Content - Shows content and metadata when expanded */}
            {expandedAnnouncements[announcement._id] && (
              <div className="w-full flex flex-col gap-4 px-8 py-4 bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
                <div className="label-sm w-full whitespace-pre-wrap break-words">{announcement.content}</div>
                <div className="label-sm w-fit ml-auto">
                  {formatDateTime(announcement.createdAt)} <br />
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
