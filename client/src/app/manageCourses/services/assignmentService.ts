import api from "@/utils/axiosInstance";

export const addAssignmentToCourse = async (
  courseId: string,
  title: string,
  description: string,
  total: number,
  weight: number,
  dueDate: string,
  files: File[]
) => {
  const formData = new FormData();
  formData.append("title", title);
  formData.append("description", description);
  formData.append("total", total.toString());
  formData.append("weight", weight.toString());
  formData.append("dueDate", dueDate);

  // Append files to the FormData object
  files.forEach((file) => {
    formData.append("files", file);
  });

  await api.post(`/assignments/${courseId}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return title;
};

export const uploadFilesToAssignment = async (
  courseId: string,
  assignmentId: string,
  files: File[]
) => {
  const formData = new FormData();
  files.forEach((file) => formData.append("files", file));

  await api.patch(
    `/assignments/editFiles/${courseId}/${assignmentId}`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );

  return files.length;
};

export const deleteFileFromAssignment = async (
  courseId: string,
  assignmentId: string,
  fileId: string
) => {
  await api.delete(
    `/assignments/editFiles/${courseId}/${assignmentId}/${fileId}`
  );
};
