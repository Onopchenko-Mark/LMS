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
  // const moduleId = "67d8ddebf740535ebf9ec14e";
  const courseId = "67d767096ad3b8195d6fa62c";
  const moduleId = "67d8fc59f3b94d328feefdc6";
  // const moduleId = "67d9003093937f640e56af73";
  const [moduleData, setModuleData] = useState(null);

  useEffect(() => {
    const fetchModule = async () => {
      try {
        const response = await api.get(`http://localhost:8080/api/modules/${courseId}/${moduleId}`);
        setModuleData(response.data);
        console.log(response.data);
      } catch (error) {
        handleAxiosError(error);
      }
    };
    fetchModule();
  }, [courseId, moduleId]);

  if (!moduleData) return <p>Loading...</p>;

  return (
    <div>
      <h2>{moduleData.title}</h2>
      <p>{moduleData.description}</p>

      <h3>Files</h3>
      {moduleData.files.length > 0 ? (
        moduleData.files.map((file) => {
          // Extract file extension from filename
          const fileExtension = file.filename.split('.').pop().toLowerCase();

          // Check if the file is a code file
          const isCodeFile = [
            'py', 'js', 'java', 'cpp', 'c', 'rb', 'php', 'go', 'ts', 'html', 'css', 'sh', 'pl', 'swift', 'r', 'lua'
          ].includes(fileExtension);

          return (
            <div key={file._id}>
              <p>File: {file._id}</p>

              {/* If it's a code file, display it in a preformatted text block */}
              {isCodeFile ? (
                <pre>
                  <code>
                    <iframe
                      src={`http://localhost:8080${file.url}`} // Adjust URL to include backend port
                      width="100%"
                      height="500px"
                      style={{ border: "none" }}
                      title={file.filename}
                    />
                  </code>
                </pre>
              ) : (
                // Otherwise, display the file using an iframe for non-code files
                <iframe
                  src={`http://localhost:8080${file.url}`} // Adjust URL to include backend port
                  width="100%"
                  height="100%"
                  style={{ border: "none" }}
                  title={file.filename}
                />
              )}
            </div>
          );
        })
      ) : (
        <p>No files available.</p>
      )}
    </div>
  );
};

export default testFile;
