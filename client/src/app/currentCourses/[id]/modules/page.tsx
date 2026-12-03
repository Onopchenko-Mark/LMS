"use client";
import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useCourseContext } from "@/context/CourseContext";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Module from "@/schema/module.types";
import FileView from "@/components/Files/FileView";
import File from "@/schema/file.types";
import getFileIcon from "@/utils/getFileIcon";
import getActivityIcon from "@/utils/getActivityIcon";
import Link from "next/link";
import { ACTIVITY_PATHS } from "@/schema/activity.types";
import { activityDueLabel } from "@/utils/relativeDue";
import type { CellStatus, MyGrades } from "@/schema/gradebook.types";
import EmptyState from "@/components/EmptyState";
import LoadError from "@/components/LoadError";

const CourseModules = () => {
  // Get the current course from context
  const { course, role } = useCourseContext();
  const courseId = course?._id;
  // State for storing modules and loading status
  const [modules, setModules] = useState<Module[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Loading until the request for the current course, role and attempt has settled
  const request = `${courseId} ${role} ${attempt}`;
  const [settled, setSettled] = useState<string | null>(null);
  const loadingModules = settled !== request;
  // Track which modules are expanded/collapsed
  const [collapsedModules, setCollapsedModules] = useState<{
    [key: string]: boolean;
  }>({});
  // Track which file is being viewed
  const [viewingFile, setViewingFile] = useState<File | null>(null);
  // A student's status per assignment and quiz, so handed-in work does not read "overdue"
  const [statuses, setStatuses] = useState<Record<string, CellStatus>>({});

  // Fetch modules when the course id changes, not on every update of the course object. A
  // response for a course the page has moved on from is dropped. A student's grades come along;
  // if they fail, the tiles only say when work was due.
  useEffect(() => {
    if (!courseId) return;
    let current = true;
    Promise.all([
      api.get<Module[]>(`/modules/${courseId}`),
      role === "student"
        ? api.get<MyGrades>(`/courses/${courseId}/grades/me`).then(({ data }) => data.items, () => [])
        : [],
    ])
      .then(([{ data }, items]) => {
        if (!current) return;
        setModules(data);
        setStatuses(Object.fromEntries(items.map((item) => [item._id, item.status])));
        setFailed(false);
      })
      .catch((error) => {
        if (!current) return;
        handleAxiosError(error);
        setFailed(true);
      })
      .finally(() => current && setSettled(request));
    return () => {
      current = false;
    };
  }, [courseId, role, request]);

  // Toggle module expansion state
  const toggleModule = (moduleId: string) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }));
  };

  // Handle file viewing
  const handleViewFile = (file: File) => {
    setViewingFile(file);
  };

  // Loading state
  if (loadingModules)
    return (
      <LoadingSpinner
        text={"Loading modules..."}
        className="w-full flex items-center justify-center flex-col gap-4 py-8"
      />
    );

  if (failed) return <LoadError text="Could not load the modules." onRetry={() => setAttempt((n) => n + 1)} />;

  // Show message when no modules are available
  if (modules.length === 0) {
    return (
      <EmptyState
        art="eggs"
        title="No modules yet"
        text="Your instructor has not added any course material. Files, quizzes and exercises show up here as soon as they do."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4 w-full">
      {viewingFile && (
        <FileView
          file={viewingFile}
          setIsViewing={() => setViewingFile(null)}
        />
      )}
      {modules.map((module, index) => {
        // An activity whose item was deleted comes back with null content; skip it
        const activities = (module.activities ?? []).filter((activity) => activity.content);
        // A module with nothing in it is its title alone, not a header over a blank body
        const filled = Boolean(module.description || activities.length || module.files?.length);
        return (
        <div
          key={module._id}
          className="flex flex-col h-fit w-full gap-0 relative"
        >
          {/* Module Header - Shows title and expand/collapse button */}
          <div className={`w-full h-fit flex justify-between gap-4 px-4 sm:px-8 py-4 bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md ${filled ? "rounded-t-lg" : "rounded-lg"}`}>
            <div className="flex gap-4 sm:gap-8 w-full min-w-0 justify-start items-center">
              <h3>{index + 1}</h3>
              <h3 className="min-w-0">{module.title}</h3>
            </div>
            <div className="flex items-center shrink-0">
              {!filled ? (
                <span className="label-sm whitespace-nowrap">No material yet</span>
              ) : (
                <button
                  type="button"
                  onClick={() => toggleModule(module._id)}
                  aria-expanded={!collapsedModules[module._id]}
                  aria-label={module.title}
                  className="rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-lms-purple-500"
                >
                  {/* Open shows a down chevron, as on every other collapsible section */}
                  {collapsedModules[module._id] ? (
                    <ChevronUp aria-hidden color="var(--black-200)" size={28} />
                  ) : (
                    <ChevronDown aria-hidden color="var(--black-200)" size={28} />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Module Content - Shows description and files when expanded */}
          {filled && !collapsedModules[module._id] && (
            <div className="w-full flex flex-col gap-4 px-8 py-4 bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
              <div className="label-sm w-full whitespace-pre-wrap break-words">{module.description}</div>

              <div className="flex flex-col gap-4 w-full">
                {/* EXERCISES SECTION*/}
                {activities.length > 0 && (
                  <>
                    <div className="label-sm text-lms-purple-500">
                      Activities
                    </div>
                    <div className="flex gap-4 w-full flex-wrap items-center">
                      {activities.map((activity, _i) => (
                        <ModuleMaterialButton
                          key={_i}
                          text={activity.content.title}
                          sub={
                            activity.content.dueDate
                              ? activityDueLabel(activity.content.dueDate, statuses[activity.content._id])
                              : undefined
                          }
                          Icon={getActivityIcon(activity)}
                          href={`/currentCourses/${courseId}/${ACTIVITY_PATHS[activity.type]}/${activity.content._id}`}
                        />
                      ))}
                    </div>
                  </>
                )}

                {/* Files Section - Only shows if module has files */}
                {module.files && module.files.length > 0 && (
                  <>
                    <div className="label-sm text-lms-purple-500">Files</div>
                    <div className="flex gap-4 w-full flex-wrap items-center">
                      {module.files.map((file, _i) => (
                        <ModuleMaterialButton
                          key={_i}
                          text={file.filename}
                          Icon={getFileIcon(file.contentType)}
                          onClick={() => handleViewFile(file)}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
        );
      })}
    </div>
  );
};

export default CourseModules;

type ModuleMaterialButtonProps = {
  text: string;
  sub?: string; // a second line, e.g. the due label
  Icon: React.FC<React.SVGProps<SVGSVGElement>>;
} & ({ href: string; onClick?: never } | { onClick: () => void; href?: never });

// min-w-0 max-w-full and [overflow-wrap:anywhere] let a long name without spaces wrap inside the
// tile instead of pushing it past the card on a phone.
const tileClass =
  "flex gap-4 relative items-center min-w-0 max-w-full text-left px-3 py-2 rounded-md bg-white/10 outline outline-2 outline-white/50 cursor-pointer inner-shadow-sm before:rounded-[inherit] shadow-small button-hover-effect focus-visible:outline-lms-purple-500 focus-visible:outline-offset-2";

// Standardized tile for module materials: a link for an activity, a button that opens a file
const ModuleMaterialButton = ({ text, sub, Icon, href, onClick }: ModuleMaterialButtonProps) => {
  const body = (
    <>
      <Icon aria-hidden color="var(--purple-600)" className="shrink-0" />
      <span className="flex flex-col min-w-0">
        <span className="label-sm text-lms-purple-600 [overflow-wrap:anywhere]">{text}</span>
        {sub && <span className="label-sm text-lms-black-300 [overflow-wrap:anywhere]">{sub}</span>}
      </span>
    </>
  );
  return href ? (
    <Link href={href} className={tileClass}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={tileClass}>
      {body}
    </button>
  );
};
