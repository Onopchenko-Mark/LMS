import { CodeLanguage } from "@/app/codeEditor/constants";
import Activity from "@/schema/activity.types";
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

// Add an activity to a module
export const addExerciseToModule = async (
  courseId: string,
  moduleId: string,
  title: string,
  description: string,
  language: CodeLanguage,
  starterCodeFile: File,
  testingCodeFile: File
) => {
  if (!starterCodeFile || !testingCodeFile) {
    throw new Error("Both starter code and testing code files are required");
  }
  const formData = new FormData();
  formData.append("courseId", courseId);
  formData.append("moduleId", moduleId);
  formData.append("title", title);
  formData.append("description", description);
  formData.append("language", language);
  formData.append("starterCode", starterCodeFile);
  formData.append("testingCode", testingCodeFile);

  const response = await api.post("/exercises/", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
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
