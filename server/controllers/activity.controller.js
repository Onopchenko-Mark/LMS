import { populateFile } from "./file.controller.js";

export const populateActivities = async (activities) => {
  return (
    await Promise.all(
      activities.map(async (activity) => {
        switch (activity.type) {
          case "Quiz":
            return await populateQuiz(activity);
          case "Assignment":
            return await populateAssignment(activity);
          case "Exercise":
            return await populateExercise(activity);
          default:
            return null; // Ensure unknown types don't break the response
        }
      })
    )
  ).filter(Boolean); // Remove null values from the array
};

const populateExercise = async (activity) => {
  if (!activity.content) return null;

  const content = activity.content.toObject();

  console.log(content);

  const [starterCodeFile, testingCodeFile] = await Promise.all([
    populateFile(content.starterCode),
    populateFile(content.testingCode),
  ]);

  return {
    type: activity.type,
    _id: content._id,
    title: content.title,
    description: content.description,
    language: content.language,
    starterCode: starterCodeFile,
    testingCode: testingCodeFile,
  };
};
