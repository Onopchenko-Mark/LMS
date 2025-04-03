import { CodeLanguage } from "@/app/manageCourses/[id]/exercises/[exerciseId]/_codeEditor/constants";
import Button from "@/components/Buttons/Button";
import FileUpload from "@/components/Inputs/FileUpload";
import Input from "@/components/Inputs/Input";
import InputWrapper from "@/components/Inputs/InputWrapper";
import { useState } from "react";
import { Accept } from "react-dropzone";
import { addExerciseToModule } from "../../../moduleService";
import { useCourseContext } from "@/app/manageCourses/CourseContext";
import Modal from "@/components/layouts/Modal";
import handleAxiosError from "@/utils/handleAxiosError";
import toast from "react-hot-toast";

// Only these file types are allowed to be uploaded as code for each language
const languageFileExtensionsMap: Record<CodeLanguage, Accept> = {
  python: {
    "text/x-python": [".py"],
  },
  javascript: {
    "application/javascript": [".js"],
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
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [exerciseLanguage, setExerciseLanguage] =
    useState<CodeLanguage>("python");
  // These are arrays but really only one file is being uploaded
  const [starterCodeFiles, setStarterCodeFiles] = useState<File[]>([]);
  const [testingCodeFiles, setTestingCodeFiles] = useState<File[]>([]);

  // Restricts uploaded files to the valid extensions for the selected language
  const validExtensions = languageFileExtensionsMap[exerciseLanguage];

  const handleAddExercise = async () => {
    if (!course || !currentModule) return;

    try {
      await addExerciseToModule(
        course._id,
        currentModule._id,
        title,
        description,
        exerciseLanguage,
        starterCodeFiles[0],
        testingCodeFiles[0]
      );
      updateCourseModule(currentModule._id);
      toast.success("Exercise added successfully!");
      closeModal();
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <Modal
      title="Add Exercise"
      closeModal={closeModal}
      footer={<Button text="Add to Module" onClick={handleAddExercise} />}
    >
      <Input
        name="title"
        type="text"
        label="Exercise Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <Input
        name="description"
        type="textarea"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        label="Exercise Description"
      />
      <Input
        name="exerciseLanguage"
        type="select"
        label="Exercise Language"
        onChange={(e) => setExerciseLanguage(e.target.value as CodeLanguage)}
        required
        value={exerciseLanguage}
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
      <InputWrapper label={"Starter Code"} name={"starterCode"}>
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
