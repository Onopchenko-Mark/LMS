"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

//define object to use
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
  const [courses, setCourses] = useState<Course[] | undefined>(undefined); // Initialize as undefined
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null); // Initialize error as null
  const router = useRouter();
  const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL;

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const response = await fetch(`${serverUrl}/courses`, {
          method: "GET",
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
    router.push(`/course/${courseId}`); // NEED TO IMPLEMENT PAGE
  };

  if (loading) {
    return <div>Loading courses...</div>;
  }

  if (error) {
    return <div style={{ color: "red" }}>Error: {error}</div>;
  }

  // handle if undefined
  if (!courses) {
    return <div>No courses found.</div>;
  }

  return (
    <div>
      <h1>Your Courses</h1>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "20px",
        }}
      >
        {courses.map((course: Course) => (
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
    </div>
  );
}
