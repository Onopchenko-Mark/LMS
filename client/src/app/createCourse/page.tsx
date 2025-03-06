"use client";
import TextInput from "@/components/Inputs/TextInput";
import SelectInput from "@/components/Inputs/SelectInput";
import { useState } from "react";
import { difficultyOptions } from "./constants";
import AdderInput from "@/components/Inputs/AdderInput";
import Toggle from "@/components/Inputs/Toggle";
import DateInput from "@/components/Inputs/DateInput";
import Button from "@/components/Buttons/Button";
import TextArea from "@/components/Inputs/TextArea";
import { InitialCourseInfo } from "@/schema/course";
import api from "@/utils/axiosInstance";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import handleAxiosError from "@/utils/handleAxiosError";
import useProtectedPage from "@/hooks/useProtectedPage";
import CreateCourseCard from "./CreateCourseCard";
import Input from "@/components/Inputs/Input";

const CreateCoursePage = () => {
  // keep track of the current student being invited to the course
  // const [student, setStudent] = useState<string>("");
  // keep track of the current prerequisite being added to the course
  const [hasDates, setHasDates] = useState<boolean>(false);
  const [prerequisite, setPrerequisite] = useState<string>("");
  const [course, setCourse] = useState<InitialCourseInfo>({
    title: "",
    description: "",
    price: "",
    image: "",
    prerequisites: [],
    status: "Draft",
  });
  const router = useRouter();

  const updateCourse = (
    key: keyof InitialCourseInfo,
    value: InitialCourseInfo[keyof InitialCourseInfo]
  ) => {
    setCourse((prev) => ({ ...prev, [key]: value }));
  };

  const handleFormSubmit = async () => {
    try {
      const response = await api.post("/courses/", course);
      const { title, _id } = response.data;
      toast.success(`Course ${title} created successfully!`);
      router.push(`/manageCourses/${_id}`);
    } catch (error) {
      handleAxiosError(error);
    }
  };

  const checkAuth = useProtectedPage();
  if (checkAuth) return checkAuth;

  return (
    <main className="w-full p-page flex flex-col gap-8">
      <h2>Create Course</h2>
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
              value={course.title}
              onChange={(e) => updateCourse("title", e.target.value)}
            />
            <Input
              label="Description"
              name="description"
              type="textarea"
              required
              extendedLabel="50 words max"
              placeholder="This course teaches ..."
              value={course.description}
              onChange={(e) => updateCourse("description", e.target.value)}
            />
            <Input
              label="Price"
              name="price"
              type="number"
              placeholder="Free"
              extendedLabel="$CAD"
              value={course.price ? course.price : ""}
              onChange={(e) => updateCourse("price", e.target.value)}
            />
            <Select
              label={"Course Visibility"}
              name={"course_visibility"}
              options={[
                { value: "Public", label: "Public" },
                { value: "Private", label: "Private" },
              ]}
              value={course.status ? course.status : "Default"}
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
              value={course.difficulty}
              onChange={(e) => updateCourse("difficulty", e.target.value)}
            />
            {/* <AdderInput
              name={"students"}
              label={"Invite Students"}
              placeholder="Invitee Email"
              className="w-full"
              description={
                "The selected students will receive an email notifying them that they are invited to this course as soon as it's published"
              }
              value={student}
              onChange={(e) => setStudent(e.target.value)}
              handleAddObject={() => {
                if (student === "" || student in course.invitedStudents) return;
                updateCourse("invitedStudents", [
                  ...course.invitedStudents,
                  student,
                ]);
                setStudent("");
              }}
              objects={course.invitedStudents}
              handleRemoveObject={(student) => {
                updateCourse(
                  "invitedStudents",
                  course.invitedStudents.filter((s) => s !== student)
                );
              }}
            /> */}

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
                    value={course.timing?.startDate || ""}
                    onChange={(e) =>
                      updateCourse("timing", {
                        startDate: e.target.value,
                        endDate: course.timing?.endDate,
                      })
                    }
                  />
                  <DateInput
                    type="date"
                    label={"End Date"}
                    name={"endDate"}
                    value={course.timing?.endDate || ""}
                    onChange={(e) =>
                      updateCourse("timing", {
                        startDate: course.timing?.startDate,
                        endDate: e.target.value,
                      })
                    }
                  />
                </>
              )}
            </div>

            <Input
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
                if (prerequisite === "" || prerequisite in course.prerequisites)
                  return;
                updateCourse("prerequisites", [
                  ...course.prerequisites,
                  prerequisite,
                ]);
                setPrerequisite("");
              }}
              objects={course.prerequisites}
              handleRemoveObject={(prerequisite) => {
                updateCourse(
                  "prerequisites",
                  course.prerequisites.filter((p) => p !== prerequisite)
                );
              }}
            />
          </div>
          <Button
            text="Next: Create Material"
            appearanceType="normal"
            onClick={() => handleFormSubmit()}
          />
        </form>
        {/* Placeholder middle column */}
        <div></div>
        <CreateCourseCard course={course} />
      </div>
    </main>
  );
};

export default CreateCoursePage;
