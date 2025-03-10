"use client";

import DateInput from "@/components/Inputs/DateInput";
import Input from "@/components/Inputs/Input";
import SelectInput from "@/components/Inputs/SelectInput";
import Toggle from "@/components/Inputs/Toggle";
import { InitialCourseInfo } from "@/schema/course.types";
import { useEffect, useState } from "react";
import api from "@/utils/axiosInstance";
import toast from "react-hot-toast";
import { useParams, useRouter } from "next/navigation";
import handleAxiosError from "@/utils/handleAxiosError";
import useProtectedPage from "@/hooks/useProtectedPage";
import { difficultyOptions } from "./constants/DifficultyOptions";
import Button from "@/components/Buttons/Button";
import { visibilityOptions } from "./constants/VisibilityOptions";
import ManageCourseCard from "./components/ManageCourseCard";

const EditInfoPage = () => {
  const router = useRouter();

  const { id } = useParams<{ id: string }>();

  const [initialCourse, setInitialCourse] = useState<InitialCourseInfo>({
    image: "",
    title: "",
    description: "",
    price: "",
    prerequisites: [],
    status: "Draft",
  });

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const response = await api.get(`/courses/${id}`);
        setInitialCourse(response.data);
      } catch (error) {
        console.log(error);
        handleAxiosError(error);
      }
    };
    fetchCourse();
  }, [id]);

  const [hasDates, setHasDates] = useState<boolean>(
    initialCourse.timing !== null && initialCourse.timing !== undefined
  );
  // const [prerequisite, setPrerequisite] = useState<string>("");

  const updateCourse = (
    key: keyof InitialCourseInfo,
    value: InitialCourseInfo[keyof InitialCourseInfo]
  ) => {
    setInitialCourse((prev) => ({ ...prev, [key]: value }));
  };

  const handleFormSubmit = async () => {
    try {
      const response = await api.put(`/courses/${id}`, initialCourse);
      const { title } = response.data;
      toast.success(`Course ${title} is updated successfully!`);
      router.push(`/manageCourses/`);
    } catch (error) {
      handleAxiosError(error);
    }
  };

  const checkAuth = useProtectedPage();
  if (checkAuth) return checkAuth;

  return (
    <main className="w-full p-page flex flex-col gap-8">
      <h2>Edit Course Information</h2>
      <div className="grid grid-cols-[2fr_1fr_2fr] gap-12">
        <form className="flex flex-col items-start gap-8 w-full">
          <div className="flex flex-col items-start gap-4 w-full">
            <h3 className="text-lms-purple-500">Basic Course Details</h3>
            <Input
              label={"Title"}
              name={"title"}
              type="text"
              required
              placeholder="Course Title"
              value={initialCourse.title}
              onChange={(e) => updateCourse("title", e.target.value)}
            />
            <Input
              label="Description"
              name="description"
              type="textarea"
              required
              extendedLabel="50 words max"
              placeholder="This course teaches ..."
              value={initialCourse.description}
              onChange={(e) => updateCourse("description", e.target.value)}
            />
            <Input
              label="Price"
              name="price"
              type="number"
              placeholder="Free"
              extendedLabel="$CAD"
              value={initialCourse.price ? initialCourse.price : ""}
              onChange={(e) => updateCourse("price", e.target.value)}
            />
            <SelectInput
              label={"Course Visibility"}
              name={"course_visibility"}
              options={visibilityOptions}
              value={initialCourse.status ? initialCourse.status : "Default"}
              onChange={(e) => updateCourse("status", e.target.value)}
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
              value={initialCourse.difficulty}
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
                    value={initialCourse.timing?.startDate || ""}
                    onChange={(e) =>
                      updateCourse("timing", {
                        startDate: e.target.value,
                        endDate: initialCourse.timing?.endDate,
                      })
                    }
                  />
                  <DateInput
                    type="date"
                    label={"End Date"}
                    name={"endDate"}
                    value={initialCourse.timing?.endDate || ""}
                    onChange={(e) =>
                      updateCourse("timing", {
                        startDate: initialCourse.timing?.startDate,
                        endDate: e.target.value,
                      })
                    }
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
            appearanceType="normal"
            onClick={() => handleFormSubmit()}
          />
        </form>

        {/* Placeholder middle column */}
        <div></div>
        <ManageCourseCard course={initialCourse} />
      </div>
    </main>
  );
};

export default EditInfoPage;
