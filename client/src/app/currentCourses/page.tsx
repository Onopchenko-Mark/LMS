"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

// Define the Course type, matching your backend schema
interface Course {
  _id: string;
  courseID: string;
  name: string;
  description?: string;
  type: string;
  instructor: { _id: string; username: string };
  students: [{ _id: string; username: string }];
  tas: [{ _id: string; username: string }];
  assignments: [{ _id: string; title: string }];
  posts: [{ _id: string; title: string }];
  createdAt: string;
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();
  const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newCourseData, setNewCourseData] = useState<
    //Create barebones for use later
    Omit<
      Course,
      | "_id"
      | "instructor"
      | "students"
      | "tas"
      | "assignments"
      | "posts"
      | "createdAt"
    >
  >({
    courseID: "",
    name: "",
    description: "",
    type: "public",
  });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const response = await fetch(`${serverUrl}/courses`, {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          const contentType = response.headers.get("content-type");

          if (contentType && contentType.includes("application/json")) {
            const data = await response.json();
            throw new Error(data.message || "Failed to fetch courses");
          } else {
            const text = await response.text();
            throw new Error(text || "Failed to fetch courses");
          }
        }

        const data = await response.json();
        setCourses(data);
      } catch (err: any) {
        console.error("Error fetching courses:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  const handleCourseClick = (courseId: string) => {
    router.push(`/course/${courseId}`);
  };

  const handleCreateCourseClick = () => {
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setNewCourseData({
      courseID: "",
      name: "",
      description: "",
      type: "public",
    });
    setCreateError(null);
  };

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    setNewCourseData({ ...newCourseData, [e.target.name]: e.target.value });
  };

  const handleCreateCourse = async () => {
    setCreating(true);
    setCreateError(null);

    try {
      const response = await fetch(`${serverUrl}/courses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          ...newCourseData,
          instructor: "67acf1d7398e8e96bec23d3b", // REPLACE with actual instructor ID logic
        }),
      });

      if (!response.ok) {
        const contentType = response.headers.get("content-type");

        if (contentType && contentType.includes("application/json")) {
          const data = await response.json();
          throw new Error(data.message || "Failed to create course");
        } else {
          const text = await response.text();
          throw new Error(text || "Failed to create course");
        }
      }

      handleModalClose();
      window.location.reload(); // Or refetch courses
    } catch (error: any) {
      console.error("Error creating course:", error);
      setCreateError(error.message);
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return <div>Loading courses...</div>;
  }

  if (error) {
    return <div style={{ color: "red" }}>Error: {error}</div>;
  }

  return (
    <div>
      <h1>Your Courses</h1>

      {courses === null ? (
        <div>Loading courses...</div>
      ) : courses.length === 0 ? (
        <div>No courses found.</div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "20px",
          }}
        >
          {courses.map((course) => (
            <div
              key={course._id}
              style={{
                border: "1px solid #ccc",
                padding: "10px",
                borderRadius: "5px",
                cursor: "pointer",
              }}
              onClick={() => handleCourseClick(course._id)}
            >
              <div
                style={{
                  backgroundColor: "#eee",
                  height: "150px",
                  marginBottom: "10px",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              ></div>
              <h3>{course.name}</h3>
              <p>{course.description}</p>
              <p>Lessons Complete: {"N/A"}</p>
            </div>
          ))}
        </div>
      )}

      <button
        style={{
          position: "fixed",
          bottom: "20px",
          right: "20px",
          backgroundColor: "#007bff",
          color: "white",
          padding: "10px 15px",
          borderRadius: "10px",
          cursor: "pointer",
        }}
        onClick={handleCreateCourseClick}
      >
        Create Course
      </button>

      {/* Modal */}
      {isModalOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <div
            style={{
              backgroundColor: "white",
              padding: "20px",
              borderRadius: "10px",
            }}
          >
            <h3>Create New Course</h3>
            {createError && <p style={{ color: "red" }}>{createError}</p>}
            <form>
              <label htmlFor="courseID">Course ID:</label>
              <br />
              <input
                type="text"
                id="courseID"
                name="courseID"
                value={newCourseData.courseID}
                onChange={handleInputChange}
                required
              />
              <br />
              <br />

              <label htmlFor="name">Course Name:</label>
              <br />
              <input
                type="text"
                id="name"
                name="name"
                value={newCourseData.name}
                onChange={handleInputChange}
                required
              />
              <br />
              <br />

              <label htmlFor="description">Description:</label>
              <br />
              <textarea
                id="description"
                name="description"
                value={newCourseData.description}
                onChange={handleInputChange}
              />
              <br />
              <br />

              <label htmlFor="type">Type:</label>
              <br />
              <select
                id="type"
                name="type"
                value={newCourseData.type}
                onChange={handleInputChange}
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
              <br />
              <br />

              <button
                type="button"
                onClick={handleCreateCourse}
                disabled={creating}
              >
                {creating ? "Creating..." : "Create Course"}
              </button>
              <button type="button" onClick={handleModalClose}>
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
