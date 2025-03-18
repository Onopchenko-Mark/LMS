"use client";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import React, { useEffect, useState } from "react";

interface File {
  _id: string;
  filename?: string;
  contentType?: string;
}

const testFile = () => {
  const courseId = "67d767096ad3b8195d6fa62c";
  const moduleId = ""; //gets all modules in the course
  // const moduleId = "67d9e4af4149177a12139d87"; //webp files
  // const moduleId = "67d9e4ee4149177a12139d97"; //pdf and png
  // const moduleId = "67d9e5224149177a12139dad"; //mjs and json file
  const [moduleData, setModuleData] = useState(null);
  const [allModulesData, setAllModulesData] = useState(null);
  const [isModuleRoute, setIsModuleRoute] = useState(false); // Track if it's /course/module or /course

  useEffect(() => {
    const fetchModule = async () => {
      try {
        // Check if we're in the /course/module or /course route
        let response;
        if (moduleId) {
          // Fetch a single module
          response = await api.get(`http://localhost:8080/api/modules/${courseId}/${moduleId}`);
          setModuleData(response.data);
          setIsModuleRoute(true);
        } else {
          // Fetch all modules in the course
          response = await api.get(`http://localhost:8080/api/modules/${courseId}`);
          setAllModulesData(response.data);
          setIsModuleRoute(false);
        }
        console.log(response.data);
      } catch (error) {
        handleAxiosError(error);
      }
    };

    fetchModule();
  }, [courseId, moduleId]);

  if (!moduleData && !allModulesData) return <p>Loading...</p>;

  // Function to render files based on their type
  const renderFiles = (files: File[]) => {
    return files.map((file) => {
      const fileExtension = file.filename.split('.').pop().toLowerCase();
      const isPlainText = file.contentType === 'text/plain';
      const isPDF = fileExtension === 'pdf';
      const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExtension);

      return (
        <div key={file._id}>
          <p>File: {file._id}</p>
          {isPlainText ? (
            <pre>
              <code>
                <iframe
                  src={`http://localhost:8080${file.url}`} // Adjust URL to include backend port
                  width="80%"
                  height="500px"
                  style={{ border: 'none' }}
                  title={file.filename}
                />
              </code>
            </pre>
          ) : (
            <div>
              {(isPDF || isImage) && (
                <>
                  {isPDF ? (
                    <iframe
                      src={`http://localhost:8080${file.url}`}
                      width="80%"
                      height="500px"
                      style={{ border: 'none' }}
                      title={file.filename}
                    />
                  ) : (
                    <img
                      src={`http://localhost:8080${file.url}`}
                      alt={file.filename}
                    />
                  )}
                </>
              )}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div>
      <h2>{isModuleRoute ? moduleData.title : "All Modules"}</h2>
      <p>{isModuleRoute ? moduleData.description : "Files for all modules in this course."}</p>

      <h3>Files</h3>
      {isModuleRoute ? (
        // Render files for the single module
        moduleData.files.length > 0 ? (
          renderFiles(moduleData.files)
        ) : (
          <p>No files available for this module.</p>
        )
      ) : (
        // Render files for all modules in the course
        allModulesData.length > 0 ? (
          allModulesData.map((module: any) => (
            <div key={module._id}>
              <h4>{module.title}</h4>
              {module.files.length > 0 ? renderFiles(module.files) : <p>No files available for this module.</p>}
            </div>
          ))
        ) : (
          <p>No modules available in this course.</p>
        )
      )}
    </div>
  );
};

export default testFile;
