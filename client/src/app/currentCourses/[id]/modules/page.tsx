"use client";
import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useCourseContext } from "@/app/currentCourses/CourseContext";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Module from "@/schema/module.types";
import FileView from "@/app/manageCourses/[id]/modules/components/material/FileView";
import File from "@/schema/file.types";

const CourseModules = () => {
  // Get the current course from context
  const { course } = useCourseContext();
  // State for storing modules and loading status
  const [modules, setModules] = useState<Module[]>([]);
  const [loadingModules, setLoadingModules] = useState(true);
  // Track which modules are expanded/collapsed
  const [expandedModules, setExpandedModules] = useState<{
    [key: string]: boolean;
  }>({});
  // Track which file is being viewed
  const [viewingFile, setViewingFile] = useState<File | null>(null);

  // Fetch modules when course changes
  useEffect(() => {
    const fetchModules = async () => {
      setLoadingModules(true);
      try {
        const response = await api.get(`/modules/${course?._id}`);
        setModules(response.data);
      } catch (error) {
        handleAxiosError(error);
      }
      setLoadingModules(false);
    };

    if (course) fetchModules();
  }, [course]);

  // Toggle module expansion state
  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) => ({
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

  // Show message when no modules are available
  if (modules.length === 0) {
    return (
      <div className="w-full flex items-center justify-center py-8">
        <div className="text-center">
          <h3 className="text-lg text-lms-purple-600 mb-2">No modules yet</h3>
          <p className="text-gray-500">Check back soon for course content</p>
        </div>
      </div>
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
      {modules.map((module, index) => (
        <div
          key={module._id}
          className="flex flex-col h-fit w-full gap-0 relative"
        >
          {/* Module Header - Shows title and expand/collapse button */}
          <div className="w-full h-fit flex justify-between gap-4 px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md">
            <div className="flex gap-8 w-full justify-start items-center">
              <h3>{index + 1}</h3>
              <h3>{module.title}</h3>
            </div>
            <div className="flex items-center">
              {expandedModules[module._id] ? (
                <ChevronUp
                  color="var(--black-200)"
                  size={28}
                  onClick={() => toggleModule(module._id)}
                  className="cursor-pointer"
                />
              ) : (
                <ChevronDown
                  color="var(--black-200)"
                  size={28}
                  onClick={() => toggleModule(module._id)}
                  className="cursor-pointer"
                />
              )}
            </div>
          </div>

          {/* Module Content - Shows description and files when expanded */}
          {expandedModules[module._id] && (
            <div className="w-full flex flex-col gap-4 px-8 py-4 bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
              <div className="label-sm w-full">{module.description}</div>

              <div className="flex flex-col gap-4 w-full">
                {/* Files Section - Only shows if module has files */}
                {module.files && module.files.length > 0 && (
                  <>
                    <div className="label-sm text-lms-purple-500">Files</div>
                    <div className="flex gap-4 w-full flex-wrap items-center">
                      {module.files.map((file, fileIndex) => (
                        <button
                          key={fileIndex}
                          onClick={() => handleViewFile(file)}
                          className="flex gap-4 items-center px-3 py-2 rounded-md bg-white/10 outline outline-2 outline-white/50 cursor-pointer hover:bg-white/20 transition-colors"
                        >
                          <div className="label-sm text-lms-purple-600">
                            {file.filename}
                          </div>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default CourseModules;
