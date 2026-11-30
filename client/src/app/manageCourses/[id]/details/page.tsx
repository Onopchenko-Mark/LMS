"use client";

import DateInput from "@/components/Inputs/DateInput";
import Input from "@/components/Inputs/Input";
import Toggle from "@/components/Inputs/Toggle";
import { Course, InitialCourseInfo } from "@/schema/course.types";
import { useState } from "react";
import api from "@/utils/axiosInstance";
import toast from "react-hot-toast";
import handleAxiosError from "@/utils/handleAxiosError";
import Button from "@/components/Buttons/Button";
import { difficultyOptions, visibilityOptions } from "@/constants/options";
import { useCourseContext } from "@/context/CourseContext";

const EditInfoPage = () => {
  const { course, fetchCourse } = useCourseContext();
  const [tempCourse, setTempCourse] = useState<Course | null>(course);
  // Initialize hasDates based on whether startDate is already present in initialCourse
  const [hasDates, setHasDates] = useState<boolean>(
    !!tempCourse && !!tempCourse.startDate && !!tempCourse.startDate
  );

  if (!tempCourse) return null;

  const updateCourse = (
    key: keyof InitialCourseInfo,
    value: InitialCourseInfo[keyof InitialCourseInfo]
  ) => {
    setTempCourse((prev) => {
      if (prev === null) return null;
      return { ...prev, [key]: value };
    });
  };

  const handleFormSubmit = async () => {
    try {
      // Only the form's fields: a stale copy of the member lists must never be sent back (H9).
      const { title, description, price, visibility, difficulty, startDate, endDate } = tempCourse;
      const response = await api.put(`/courses/${tempCourse._id}`, {
        title, description, price, visibility, difficulty, startDate, endDate,
      });
      toast.success(`Course ${response.data.title} is updated successfully!`);
      fetchCourse(tempCourse._id);
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <main className="w-full flex flex-col gap-8">
      <form className="flex flex-col items-start gap-8 w-full">
        <div className="flex flex-col items-start gap-4 w-full">
          <h3 className="text-lms-purple-500">Basic Course Details</h3>
          <Input
            label={"Title"}
            name={"title"}
            type="text"
            required
            placeholder="Course Title"
            value={tempCourse.title}
            onChange={(e) => updateCourse("title", e.target.value)}
          />
          <Input
            label="Description"
            name="description"
            type="textarea"
            required
            extendedLabel="50 words max"
            placeholder="This course teaches ..."
            value={tempCourse.description}
            onChange={(e) => updateCourse("description", e.target.value)}
          />
          <Input
            label="Price"
            name="price"
            type="number"
            placeholder="Free"
            extendedLabel="$CAD"
            value={tempCourse.price ? tempCourse.price : ""}
            onChange={(e) => updateCourse("price", e.target.value)}
          />
          <Input
            type="select"
            label={"Course Visibility"}
            name={"course_visibility"}
            options={visibilityOptions}
            value={tempCourse.visibility ? tempCourse.visibility : "Default"}
            onChange={(e) => updateCourse("visibility", e.target.value)}
          />
        </div>

        {/* OPTIONAL COURSE DETAILS */}
        <div className="flex flex-col items-start gap-6 w-full">
          <h3 className="text-lms-purple-500">Optional Course Details</h3>
          <Input
            type="select"
            label="Course Difficulty"
            name="difficulty"
            options={difficultyOptions}
            value={tempCourse.difficulty}
            onChange={(e) => updateCourse("difficulty", e.target.value)}
          />

          <div className="flex flex-col gap-2">
            <div className="flex gap-4 items-center justify-start">
              <div className="label-sm text-lms-black-600 font-semibold">
                This course has start and end dates?
              </div>
              <Toggle
                on={hasDates}
                onClick={() => setHasDates((prev) => !prev)}
              />
            </div>
            {hasDates && (
              <>
                <Input
                  type="date"
                  label={"Start Date"}
                  name={"startDate"}
                  value={tempCourse.startDate || ""} // Access startDate directly
                  onChange={(e) => updateCourse("startDate", e.target.value)} // Update startDate directly
                />
                <DateInput
                  type="date"
                  label={"End Date"}
                  name={"endDate"}
                  value={tempCourse.endDate || ""} // Access endDate directly
                  onChange={(e) => updateCourse("endDate", e.target.value)} // Update endDate directly
                />
              </>
            )}
          </div>

          {/* TODO: Have Bug Since Backend Does Not Have Prerequisites */}
          {/* <Input
              type="adder"
              name={"prerequisites"}
              label={"Add Prerequisites"}
              placeholder="Prerequisite Name"
              className="w-full"
              description={
                "Please add all the prerequisites that are required to take this course, i.e. 'JavaScript', 'React', 'Node.js'"
              }
              value={prerequisite}
              onChange={(e) => setPrerequisite(e.target.value)}
              handleAddObject={() => {
                if (
                  prerequisite === "" ||
                  prerequisite in initialCourse.prerequisites
                )
                  return;
                updateCourse("prerequisites", [
                  ...initialCourse.prerequisites,
                  prerequisite,
                ]);
                setPrerequisite("");
              }}
              objects={initialCourse.prerequisites}
              handleRemoveObject={(prerequisite) => {
                updateCourse(
                  "prerequisites",
                  initialCourse.prerequisites.filter((p) => p !== prerequisite)
                );
              }}
            /> */}
        </div>
        <Button
          text="Complete Edit"
          appearance="normal"
          onClick={() => handleFormSubmit()}
        />
      </form>
    </main>
  );
};

export default EditInfoPage;
