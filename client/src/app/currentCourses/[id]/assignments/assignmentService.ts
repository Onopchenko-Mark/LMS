import api from "@/utils/axiosInstance";

export const addSubmissionToAssignment = async (
  courseId: string,
  assignmentId: string,
  files: File[]
) => {
  const formData = new FormData();
  files.forEach((file) => formData.append("files", file));

  await api.post(`/assignments/submit/${courseId}/${assignmentId}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return files.length;
};
