import Activity, { ACTIVITY_PATHS } from "@/schema/activity.types";
import api from "@/utils/axiosInstance";

// this file is used to manage the modules of a course
// it contains functions to add, edit, and delete modules and activities
// through interactions with the server

// Add a module to course
export const addModuleToCourse = async (
  courseId: string,
  title: string,
  description: string,
  files: File[]
) => {
  const formData = new FormData();
  formData.append("title", title);
  formData.append("description", description);

  // Append files to the FormData object
  files.forEach((file) => {
    formData.append("files", file);
  });

  await api.post(`/modules/${courseId}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return title;
};

// Assignments are served under /assignments/:courseId; quizzes and exercises under /courses/:courseId.
export const deleteActivityFromModule = async (
  courseId: string,
  { type, content }: Activity
) => {
  const url =
    type === "Assignment"
      ? `/assignments/${courseId}/${content._id}`
      : `/courses/${courseId}/${ACTIVITY_PATHS[type]}/${content._id}`;
  await api.delete(url);
};

// Upload files to a module
export const uploadFilesToModule = async (
  courseId: string,
  moduleId: string,
  files: File[]
) => {
  const formData = new FormData();
  files.forEach((file) => formData.append("files", file));

  await api.patch(`/modules/editFiles/${courseId}/${moduleId}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return files.length;
};

export const deleteFileFromModule = async (
  courseId: string,
  moduleId: string,
  fileId: string
) => {
  await api.delete(`/modules/editFiles/${courseId}/${moduleId}/${fileId}`);
};
