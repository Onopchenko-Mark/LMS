"use client";
import ExploreCourseCard from "@/components/CourseCards/ExploreCourseCard";
import Input from "@/components/Inputs/Input";
import Select from "@/components/Inputs/Select";
import { useState } from "react";
import { difficultyOptions, visibilityOptions } from "./constants";
import AdderInput from "@/components/Inputs/AdderInput";
import Toggle from "@/components/Inputs/Toggle";
import DateInput from "@/components/Inputs/DateInput";
import Button from "@/components/Buttons/Button";
import TextArea from "@/components/Inputs/TextArea";

const CreateCoursePage = () => {
  const [name, setName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [price, setPrice] = useState<number | null>(null);

  const [student, setStudent] = useState<string>("");
  const [invitedStudents, setInvitedStudents] = useState<string[]>([]);

  const [hasDates, setHasDates] = useState<boolean>(false);

  const [prerequisite, setPrerequisite] = useState<string>("");
  const [prerequisites, setPrerequisites] = useState<string[]>([]);

  return (
    <main className="px-[10%] w-full pt-[10vh] flex flex-col gap-8">
      <h2>Create Course</h2>
      <div className="grid grid-cols-[2fr_1fr_2fr] gap-12">
        <form className="flex flex-col items-start gap-8 w-full">
          <div className="flex flex-col items-start gap-4 w-full">
            <h3 className="text-lms-purple-500">Basic Course Details</h3>
            <Input
              label={"Name"}
              name={"name"}
              type="text"
              required
              placeholder="Course Title"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <TextArea
              label="Description"
              name="description"
              type="text"
              required
              extendedLabel="50 words max"
              placeholder="This course teaches ..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Input
              label="Price"
              name="price"
              type="number"
              required
              placeholder="Free"
              extendedLabel="$CAD"
              value={price || ""}
              onChange={(e) => setPrice(Number(e.target.value))}
            />
            <Select
              label="Course Visibility"
              required
              name="visibility"
              options={visibilityOptions}
            />
          </div>
          {/* OPTIONAL COURSE DETAILS */}
          <div className="flex flex-col items-start gap-6 w-full">
            <h3 className="text-lms-purple-500">Optional Course Details</h3>
            <Select
              label="Course Difficulty"
              name="difficulty"
              options={difficultyOptions}
            />
            <AdderInput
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
                if (student === "" || student in invitedStudents) return;
                setInvitedStudents([...invitedStudents, student]);
                setStudent("");
              }}
              objects={invitedStudents}
              handleRemoveObject={(student) => {
                setInvitedStudents(
                  invitedStudents.filter((s) => s !== student)
                );
              }}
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
                  <DateInput label={"Start Date"} name={"startDate"} />
                  <DateInput label={"End Date"} name={"startDate"} />
                </>
              )}
            </div>

            <AdderInput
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
                if (prerequisite === "" || prerequisite in prerequisites)
                  return;
                setPrerequisites([...prerequisites, prerequisite]);
                setPrerequisite("");
              }}
              objects={prerequisites}
              handleRemoveObject={(prerequisite) => {
                setPrerequisites(
                  prerequisites.filter((p) => p !== prerequisite)
                );
              }}
            />
          </div>
          <Button
            text="Next: Create Material"
            type="submit"
            appearanceType="normal"
          />
        </form>
        {/* Placeholder middle column */}
        <div></div>
        <ExploreCourseCard
          title={name}
          description={description}
          prerequisites={prerequisites}
          price={price || 0}
          lessons={0}
          duration={""}
          className="sticky top-[10vh]"
        />
      </div>
    </main>
  );
};

export default CreateCoursePage;
