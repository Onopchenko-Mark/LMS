"use client";
import File from "@/schema/file.types";
import ModuleMaterial from "./ModuleMaterial";
import { deleteFileFromModule } from "../../../../services/moduleService";
import { useCourseContext } from "@/context/CourseContext";
import Module from "@/schema/module.types";
import handleAxiosError from "@/utils/handleAxiosError";
import toast from "react-hot-toast";
import { useState } from "react";
import FileView from "@/components/Files/FileView";
import getFileIcon from "@/utils/getFileIcon";

type ModuleFileProps = {
  file: File;
  module: Module;
};

const ModuleFile = ({ file, module }: ModuleFileProps) => {
  const { course, role, fetchCourse } = useCourseContext();
  const { filename, contentType } = file;
  const [isViewing, setIsViewing] = useState(false);
  const FileIcon = getFileIcon(contentType);

  const handleViewFile = async () => {
    setIsViewing(true);
  };

  const handleDeleteFile = async () => {
    if (!course) return;

    try {
      await deleteFileFromModule(course._id, module._id, file._id);
      toast.success(
        `File "${filename}" deleted successfully from ${module.title}`
      );
      // TODO: change so that only module is fetched
      fetchCourse(course._id);
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <>
      {isViewing && <FileView file={file} setIsViewing={setIsViewing} />}
      <ModuleMaterial
        title={filename}
        Icon={FileIcon}
        handleClick={handleViewFile}
        handleDelete={role === "instructor" ? handleDeleteFile : undefined}
      />
    </>
  );
};

export default ModuleFile;
