"use client";

import FileView from "@/components/Files/FileView";
import { useEffect, useState } from "react";
import File from "@/schema/file.types";
import { useCourseContext } from "../../CourseContext";
import Assignment from "@/schema/assignment.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import { ChevronDown, ChevronUp } from "lucide-react";
import AddSubmissionButton from "./components/AddSubmissionButton";

const CourseAssignments = () => {
  const { course } = useCourseContext();

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loadingAssignments, setLoadingAssignments] = useState<boolean>(true);

  const [expandedAssignments, setExpandedAssignments] = useState<{
    [key: string]: boolean;
  }>({});

  const [viewingFile, setViewingFile] = useState<File | null>(null);

  useEffect(() => {
    const fetchAssignments = async () => {
      setLoadingAssignments(true);

      try {
        const response = await api.get(`/assignments/${course?._id}`);
        setAssignments(response.data);
      } catch (error) {
        handleAxiosError(error);
      } finally {
        setLoadingAssignments(false);
      }
    };

    if (course) {
      fetchAssignments();
    }
  }, [course]);

  const toggleAssignment = (assignmentId: string) => {
    setExpandedAssignments((prev) => ({
      ...prev,
      [assignmentId]: !prev[assignmentId],
    }));
  };

  const handleViewFile = (file: File) => {
    setViewingFile(file);
  };

  if (loadingAssignments)
    return (
      <LoadingSpinner
        text={"Loading assignments..."}
        className="w-full flex items-center justify-center flex-col gap-4 py-8"
      />
    );

  if (assignments.length === 0) {
    return (
      <div className="w-full flex items-center justify-center py-8">
        <div className="text-center">
          <h3 className="text-lg text-lms-purple-600 mb-2">
            No assignments yet
          </h3>
          <p className="text-gray-500">Check back soon for course content</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-4 w-full">
        {viewingFile && (
          <FileView
            file={viewingFile}
            setIsViewing={() => setViewingFile(null)}
          />
        )}
        {assignments.map((assignment: Assignment, index: number) => (
          <div
            key={assignment._id}
            className="flex flex-col h-fit w-full gap-0 relative"
          >
            {/* Assignment Header - Shows title and expand/collapse button */}
            <div className="w-full h-fit flex justify-between gap-4 px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md">
              <div className="flex gap-8 w-full justify-start items-center">
                <h3>{index + 1}</h3>
                <h3>{assignment.title}</h3>
              </div>
              <div className="flex items-center">
                {expandedAssignments[assignment._id] ? (
                  <ChevronUp
                    color="var(--black-200)"
                    size={28}
                    onClick={() => toggleAssignment(assignment._id)}
                    className="cursor-pointer"
                  />
                ) : (
                  <ChevronDown
                    color="var(--black-200)"
                    size={28}
                    onClick={() => toggleAssignment(assignment._id)}
                    className="cursor-pointer"
                  />
                )}
              </div>
            </div>

            {/* Assignment Content - Shows description and files when expanded */}
            {expandedAssignments[assignment._id] && (
              <div className="w-full flex flex-col gap-4 px-8 py-4 bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
                <div className="flex flex-col gap-1 w-full">
                  <div className="label-sm text-lms-purple-500">
                    Description
                  </div>
                  <div className="label-sm w-full">
                    {assignment.description ? assignment.description : "N/A"}
                  </div>
                </div>

                <div className="flex gap-3 w-full">
                  <div className="label-sm text-lms-purple-500">Total</div>
                  <div className="label-sm w-full">{assignment.total}</div>
                </div>

                <div className="flex gap-3 w-full">
                  <div className="label-sm text-lms-purple-500">Weight</div>
                  <div className="label-sm w-full">{assignment.weight}</div>
                </div>

                <div className="flex flex-col gap-1 w-full">
                  <div className="label-sm text-lms-purple-500">Due Date</div>
                  <div className="label-sm w-full">
                    {assignment.dueDate ? assignment.dueDate : "N/A"}
                  </div>
                </div>

                <div className="flex flex-col gap-4 w-full">
                  {/* Files Section - Only shows if module has files */}
                  {assignment.files && assignment.files.length > 0 && (
                    <>
                      <div className="label-sm text-lms-purple-500">Files</div>
                      <div className="flex gap-4 w-full flex-wrap items-center">
                        {assignment.files.map(
                          (file: File, fileIndex: number) => (
                            <button
                              key={fileIndex}
                              onClick={() => handleViewFile(file)}
                              className="flex gap-4 items-center px-3 py-2 rounded-md bg-white/10 outline outline-2 outline-white/50 cursor-pointer hover:bg-white/20 transition-colors"
                            >
                              <div className="label-sm text-lms-purple-600">
                                {file.filename}
                              </div>
                            </button>
                          )
                        )}
                      </div>
                    </>
                  )}
                </div>

                <div className="flex flex-col gap-4 w-full">
                  {/* Submission Section */}
                  <div className="label-sm text-lms-purple-500">Submission</div>
                  <AddSubmissionButton assignment={assignment} />

                  {/* Grade Section */}
                  <div className="label-sm text-lms-purple-500">Grade</div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
};

export default CourseAssignments;
