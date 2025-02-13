import { Router } from "express";
import { CourseModel } from "../models/courseSchema.js"; // Import your Course model
import { AssignmentModel } from "../models/assignmentSchema.js"; // Import your assignment model
import { UserModel } from "../models/userSchema.js"; // Import your Course model

const router = Router();

// NEED TO UPDATE FUNCTION SO ONLY INSTRUCTOR CAN CREATE UNDER INSTRUCTORS ID
// Create a new course
router.post("/", async (req, res) => {
  try {
    const { courseID } = req.body; // Extract the courseID from the request body

    // Check if a course with the given courseID already exists
    const existingCourse = await CourseModel.findOne({ courseID });

    if (existingCourse) {
      return res
        .status(400)
        .json({ message: "Course with this ID already exists" }); // 400 Bad Request
    }

    // 2. If the courseID is unique, create the new course
    const newCourse = new CourseModel(req.body);
    await newCourse.save();
    res.status(201).json(newCourse);
  } catch (error) {
    console.error("Error creating course:", error);
    res.status(500).json({ message: error.message });
  }
});

// NEED TO IMPLEMENT GET ALL COURSES FOR USER?
// Get all courses
router.get("/", async (req, res) => {
  try {
    const courses = await CourseModel.find(); // Find all courses in the collection
    res.json(courses);
  } catch (error) {
    console.error("Error getting courses:", error);
    res.status(500).json({ message: error.message });
  }
});

// Get a specific course by ID
router.get("/:id", async (req, res) => {
  try {
    const course = await CourseModel.findById(req.params.id)
      .populate("instructor") // Populate instructor details
      .populate("students") // Populate students details
      .populate("tas") // Populate TAs details
      .populate("assignments") // Populate assignments details
      .populate("posts"); // Populate posts details

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }
    res.json(course);
  } catch (error) {
    console.error("Error getting course:", error);
    res.status(500).json({ message: error.message });
  }
});

// Update a course
router.put("/:id", async (req, res) => {
  try {
    const updatedCourse = await CourseModel.findByIdAndUpdate(
      req.params.id,
      req.body, // Update with data from the request body
      { new: true, runValidators: true } // Return the updated course and validate
    );
    if (!updatedCourse) {
      return res.status(404).json({ message: "Course not found" });
    }
    res.json(updatedCourse);
  } catch (error) {
    console.error("Error updating course:", error);
    res.status(500).json({ message: error.message });
  }
});

// Delete a course
router.delete("/:id", async (req, res) => {
  try {
    const deletedCourse = await CourseModel.findByIdAndDelete(req.params.id);
    if (!deletedCourse) {
      return res.status(404).json({ message: "Course not found" });
    }
    res.status(204).end(); // No Content for successful delete
  } catch (error) {
    console.error("Error deleting course:", error);
    res.status(500).json({ message: error.message });
  }
});

// NEED TO AUTHENTICATE AS INSTRUCTOR
// Add a student to a course
router.post("/:id/students/:studentId", async (req, res) => {
  try {
    const studentId = req.params.studentId;

    // Verify the studentId and role
    const studentUser = await UserModel.findById(studentId);
    if (!studentUser || studentUser.role !== "student") {
      return res
        .status(400)
        .json({ message: "Invalid studentId. User is not a student." });
    }

    // Check for duplicates
    const course = await CourseModel.findById(req.params.id);
    if (course.students.includes(studentId)) {
      return res
        .status(400)
        .json({ message: "Student already enrolled in this course." });
    }

    // Add the student to the course AND the course to the student
    const updatedCourse = await CourseModel.findByIdAndUpdate(
      req.params.id,
      { $push: { students: studentId } },
      { new: true, runValidators: true }
    ).populate("students");

    if (!updatedCourse) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Update the student's courses array
    await UserModel.findByIdAndUpdate(
      studentId,
      { $push: { courses: req.params.id } },
      { new: true, runValidators: true }
    );

    res.json(updatedCourse);
  } catch (error) {
    console.error("Error adding student to course:", error);
    res.status(500).json({ message: error.message });
  }
});

// NEED TO AUTHENTICATE AS INSTRUCTOR
// Remove a student from a course
router.delete("/:id/students/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;

    // Verify that the course exists
    const course = await CourseModel.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Verify that the student is actually in the course's students array
    if (!course.students.includes(studentId)) {
      return res
        .status(400)
        .json({ message: "Student is not enrolled in this course." });
    }

    // Remove student from the course and the course from the student's courses
    const updatedCourse = await CourseModel.findByIdAndUpdate(
      req.params.id,
      { $pull: { students: studentId } },
      { new: true, runValidators: true }
    ).populate("students"); // Populate after update

    if (!updatedCourse) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Remove the course from the student's courses array
    await UserModel.findByIdAndUpdate(
      studentId,
      { $pull: { courses: req.params.id } },
      { new: true, runValidators: true }
    );

    res.json(updatedCourse); // Send back the updated course
  } catch (error) {
    console.error("Error removing student from course:", error);
    res.status(500).json({ message: error.message });
  }
});

export default router;
