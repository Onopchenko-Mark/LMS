import { CodeLanguage } from "@/components/CodeEditor/constants";
import Button from "@/components/Buttons/Button";
import FileUpload from "@/components/Inputs/FileUpload";
import Input from "@/components/Inputs/Input";
import InputWrapper from "@/components/Inputs/InputWrapper";
import { useState } from "react";
import { Accept } from "react-dropzone";
import { addExerciseToModule } from "@/app/manageCourses/services/exerciseService";
import { useCourseContext } from "@/context/CourseContext";
import Modal from "@/components/layouts/Modal";
import handleAxiosError from "@/utils/handleAxiosError";
import toast from "react-hot-toast";
import { InitialExerciseInfo } from "@/schema/exercise.types";

// Only these file types are allowed to be uploaded as code for each language
const languageFileExtensionsMap: Record<CodeLanguage, Accept> = {
  python: {
    "text/x-python": [".py"],
  },
  javascript: {
    "application/javascript": [".js", ".mjs"],
  },
  java: {
    "text/x-java-source": [".java"],
  },
};

type AddExerciseModalProps = {
  closeModal: () => void;
};

const AddExerciseModal = ({ closeModal }: AddExerciseModalProps) => {
  const { course, currentModule, updateCourseModule } = useCourseContext();
  // Single-file slots: FileUpload replaces the file on each new drop
  const [starterCodeFiles, setStarterCodeFiles] = useState<File[]>([]);
  const [testingCodeFiles, setTestingCodeFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);

  const [exercise, setExercise] = useState<InitialExerciseInfo>({
    title: "",
    description: "",
    language: "python",
    starterCode: null,
    testingCode: null,
    ReadMe: "",
  });

  const updateExercise = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    setExercise((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Restricts uploaded files to the valid extensions for the selected language
  const validExtensions = languageFileExtensionsMap[exercise.language];

  const handleAddExercise = async () => {
    if (!course || !currentModule) return;
    const [starterCode] = starterCodeFiles;
    const [testingCode] = testingCodeFiles;
    if (!starterCode || !testingCode)
      return toast.error(
        !starterCode && !testingCode
          ? "Please upload the starter code and testing code files."
          : `Please upload the ${starterCode ? "testing" : "starter"} code file.`
      );
    if (saving) return;
    setSaving(true);

    try {
      await addExerciseToModule(course._id, currentModule._id, {
        ...exercise,
        starterCode,
        testingCode,
      });
      updateCourseModule(currentModule._id);
      toast.success("Exercise added successfully!");
      closeModal();
    } catch (error) {
      handleAxiosError(error);
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Add Exercise"
      closeModal={closeModal}
      footer={
        <Button
          text={saving ? "Saving..." : "Add to Module"}
          onClick={handleAddExercise}
          disabled={saving}
        />
      }
    >
      <Input
        name="title"
        type="text"
        label="Exercise Title"
        value={exercise.title}
        onChange={updateExercise}
        required
      />
      <Input
        name="description"
        type="textarea"
        value={exercise.description}
        onChange={updateExercise}
        label="Exercise Description"
      />
      <Input
        name="language"
        type="select"
        label="Exercise Language"
        onChange={updateExercise}
        required
        value={exercise.language}
        options={
          [
            {
              label: "JavaScript",
              value: "javascript",
            },
            {
              label: "Python",
              value: "python",
            },
            {
              label: "Java",
              value: "java",
            },
          ] as { label: string; value: CodeLanguage }[]
        }
      />
      <InputWrapper label={"Starter Code"} name={"starterCode"} required>
        <FileUpload
          files={starterCodeFiles}
          setFiles={setStarterCodeFiles}
          acceptedFiles={validExtensions}
          maxFiles={1}
        />
      </InputWrapper>
      <InputWrapper
        label={"Testing Code"}
        name={"testingCode"}
        required
        description="Please upload the code that will be run to test the student's code."
      >
        <FileUpload
          files={testingCodeFiles}
          setFiles={setTestingCodeFiles}
          acceptedFiles={validExtensions}
          maxFiles={1}
        />
      </InputWrapper>
    </Modal>
  );
};

export default AddExerciseModal;
