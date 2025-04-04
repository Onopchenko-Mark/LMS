import api from "@/utils/axiosInstance";
import Exercise, { InitialExerciseInfo } from "@/schema/exercise.types";

// Creates an exercise and saves it to the "Classwork" section of the course
// without adding it to any one module
export const addExerciseToCourse = async (
  courseId: string,
  exercise: InitialExerciseInfo
) => {
  const formData = createFormData(courseId, exercise);

  const response = await api.post(`/courses/${courseId}/exercises`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

// Creates an exercise and saves it to the "Classwork" section of the course
// and adds it to the specified module (provided no other module uses the same exercise)
export const addExerciseToModule = async (
  courseId: string,
  moduleId: string,
  exercise: InitialExerciseInfo
) => {
  const formData = createFormData(courseId, exercise);
  formData.append("moduleId", moduleId);

  const response = await api.post(`/courses/${courseId}/exercises`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

// Appends all the exercise info to a FormData object
// to be used when creating a new exercise
const createFormData = (courseId: string, exercise: InitialExerciseInfo) => {
  if (!exercise.starterCode || !exercise.testingCode)
    throw new Error("Both starter code and testing code files are required");

  const formData = new FormData();
  formData.append("courseId", courseId);
  formData.append("title", exercise.title);
  formData.append("description", exercise.description);
  formData.append("language", exercise.language);
  formData.append("starterCode", exercise.starterCode);
  formData.append("testingCode", exercise.testingCode);

  return formData;
};
