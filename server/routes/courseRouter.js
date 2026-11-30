import { Router } from "express";
import { checkObjectId } from "../src/middleware/validate.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js"; // Import Course model
import { AssignmentModel } from "../models/courseSchemas/assignmentSchema.js"; // Import assignment model
import { UserModel } from "../models/userSchema.js"; // Import user model
import { DocumentModel } from "../models/documentSchema.js"; // Import Document model

const router = Router();
router.param("id", checkObjectId);

// Create a course document (text editor) when a new course is created
async function createDocumentForCourse(username, courseId) {
  try {
    // Check if a document with the courseId already exists
    const existingDocument = await DocumentModel.findById(courseId);
    if (existingDocument) {
      console.log(`Document already exists for course ID: ${courseId}`);
      return existingDocument; // Maybe NULL instead?
    }

    // Create the new document instance with the current user as the owner
    const newDocument = new DocumentModel({
      _id: courseId, // Using courseId as document ID
      title: "Untitled Document",
      data: "",
      owner: username,
      sharedUsers: [], // Empty by default
    });

    // Save the document
    const savedDocument = await newDocument.save();
    console.log(`Document created for course ID: ${courseId}`);
    return savedDocument;
  } catch (error) {
    console.error("Error occurred while creating the document:", error);
    return null; // Or throw the error if you want the calling function to handle it
  }
}

// Reusable function to delete a document by its ID
async function deleteDocumentForCourse(courseId) {
  try {
    const document = await DocumentModel.findById(courseId);
    if (!document) {
      console.log(`Document with ID ${courseId} not found.`);
      return { message: "Document not found" };
    }

    // Delete the document
    const result = await DocumentModel.deleteOne({ _id: courseId });
    console.log(`Document with ID ${courseId} deleted successfully.`);
    return { message: "Document deleted successfully", result };
  } catch (error) {
    console.error("Error occurred while deleting the document:", error);
    return { message: "An error occurred while deleting the document." };
  }
}

// Create a new course
router.post("/", async (req, res) => {
  try {
    const { title } = req.body;

    // Check if the user is logged in
    if (!req.session.user)
      return res.status(401).json({ message: "Unauthorized: Please sign in." });

    // Check if a course with the given name already exists
    const existingCourse = await CourseModel.findOne({ title });

    if (existingCourse) {
      return res
        .status(400)
        .json({ message: "Course with this title already exists" });
    }

    // Create the new course (with instructor info)
    const newCourse = new CourseModel({
      ...req.body,
      instructor: req.session.user._id,
    });

    const savedCourse = await newCourse.save();

    // After successfully saving the course, create the associated document
    const owner = req.session.user._id;
    const courseId = savedCourse._id;
    const newDocument = await createDocumentForCourse(owner, courseId);

    // Send the document information back in the response
    const responseData = {
      course: savedCourse,
      document: newDocument, // This might be null if document creation failed
    };

    // FRONTEND only needs the course data
    res.status(201).json(newCourse);
  } catch (error) {
    console.error("Error creating course:", error);
    res.status(500).json({ message: error.message });
  }
});

// Get enrolled courses (For courses as a student)
router.get("/enrolled", async (req, res) => {
  try {
    // Check if the user is logged in and has courses
    if (!req.session.user)
      return res.status(401).json({ message: "Unauthorized: Please sign in." });

    // Find courses where the user is a student
    const courses = await CourseModel.find({
      students: req.session.user._id,
    });

    if (!courses || courses.length === 0) {
      return res.json([]);
    }

    res.json(courses);
  } catch (error) {
    //console.error("Error getting courses:", error);
    res.status(500).json({ message: error.message });
  }
});

// Get all public courses
router.get("/public", async (req, res) => {
  try {
    let publicCourses;

    // Check if user is logged in (using session based auth like /current route)
    if (req.session.user) {
      const userId = req.session.user._id;

      // Get IDs of courses the user IS enrolled in (using students array)
      const enrolledCourses = await CourseModel.find({ students: userId });
      const enrolledCourseIds = enrolledCourses.map((course) => course._id);

      // Query for public courses that are NOT in the enrolledCourseIds list
      // AND are NOT instructed by the current user
      publicCourses = await CourseModel.find({
        visibility: "Public",
        status: "Published",
        _id: { $nin: enrolledCourseIds }, // $nin: not in
        instructor: { $ne: userId }, // Add condition: instructor is NOT the current user
      });
    } else {
      // If user is not logged in, just return all public courses as before
      publicCourses = await CourseModel.find({
        visibility: "Public",
        status: "Published",
      });
    }

    if (!publicCourses || publicCourses.length === 0) {
      return res.json([]); // Return an empty array if no public courses
    }

    // Respond with the courses
    res.json(publicCourses);
  } catch (error) {
    //console.error("Error getting public courses:", error);
    res.status(500).json({ message: error.message });
  }
});

// Get all courses I am managing
router.get("/managing", async (req, res) => {
  try {
    // Authentication: Check if user is logged in
    if (!req.session.user)
      return res.status(401).json({ message: "Unauthorized: Please sign in." });

    const instructorId = req.session.user._id; // Get instructor ID from session

    // Find courses where the instructor field matches the logged-in user's ID
    const instructorCourses = await CourseModel.find({
      instructor: instructorId,
    });

    if (!instructorCourses || instructorCourses.length === 0) {
      // No Content - successful request, but no courses found for this instructor
      return res.json([]);
    }

    // Respond with the courses
    res.json(instructorCourses);
  } catch (error) {
    //console.error("Error getting instructor courses:", error);
    res.status(500).json({ message: error.message });
  }
});

// IMPLEMENT MORE WHEN WE CREATE COURSES PAGE
// Get a specific course by ID
router.get("/:id", async (req, res) => {
  try {
    const course = await CourseModel.findById(req.params.id)
      .populate("instructor") // Populate instructor details
      .populate("students") // Populate students details
      .populate("tas") // Populate TAs details
      .populate("assignments") // Populate assignments details
      .populate("modules") // Populate assignments details
      .populate("announcements"); // Populate assignments details
    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Check if the user is a student in the course
    const isStudent = course.students.some(
      (student) =>
        req.session.user &&
        student._id.toString() === req.session.user._id.toString()
    );

    // Check if the user is the instructor of the course
    const isInstructor =
      req.session.user &&
      course.instructor._id.toString() === req.session.user._id.toString();

    // Check if the user is a TA for the course
    const isTA = course.tas.some(
      (ta) =>
        req.session.user &&
        ta._id.toString() === req.session.user._id.toString()
    );

    if (isStudent && !isInstructor && !isTA) {
      // If the user is a student, and NOT an instructor and NOT a TA, hide the students and TAs lists
      const modifiedCourse = {
        ...course.toObject(), // Convert Mongoose document to plain JavaScript object
        students: undefined,
        tas: undefined,
      };
      res.json(modifiedCourse);
    } else {
      // If the user is an instructor, a TA, or not a student, return the course as is
      res.json(course);
    }
  } catch (error) {
    //console.error("Error getting course:", error);
    res.status(500).json({ message: error.message });
  }
});

// Update a course
router.put("/:id", async (req, res) => {
  try {
    const courseId = req.params.id;

    const course = await CourseModel.findById(courseId).populate("instructor"); // Populate instructor to access instructor info

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Authorization check: Ensure user is the instructor
    // Check if the user is the instructor of the course
    const isNotInstructor =
      req.session.user &&
      course.instructor._id.toString() !== req.session.user._id.toString();
    if (isNotInstructor) {
      return res
        .status(403)
        .json({ message: "You are not authorized to update this course" });
    }

    const updatedCourse = await CourseModel.findByIdAndUpdate(
      courseId,
      { ...req.body, updatedAt: Date.now() }, // Update updatedAt manually+changes
      { new: true, runValidators: true } // Return the updated course and validate
    ).populate("instructor"); // Optionally populate instructor in the updated course as well

    // final check
    if (!updatedCourse) {
      return res
        .status(404)
        .json({ message: "Course not found after update attempt" });
    }
    res.json(updatedCourse);
  } catch (error) {
    console.error("Error updating course:", error);
    res.status(500).json({ message: error.message });
  }
});

// Update Course Status
router.put("/status/:id", async (req, res) => {
  try {
    const courseId = req.params.id;
    // Get the new status from the request body
    const newStatus = req.body.status;

    // Define the allowed status values
    const allowedStatus = ["Published", "Draft", "Archived"];
    // Validate if the provided status value is one of the allowed options
    if (!allowedStatus.includes(newStatus)) {
      return res.status(400).json({
        message: `Invalid Status. Only: ${allowedStatus.join(", ")}`,
      });
    }

    // Populate instructor to access instructor info
    const course = await CourseModel.findById(courseId).populate("instructor");

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Authorization check: Ensure user is the instructor
    // Check if the user is the instructor of the course
    const isNotInstructor =
      req.session.user &&
      course.instructor._id.toString() !== req.session.user._id.toString();
    if (isNotInstructor) {
      return res
        .status(403)
        .json({ message: "You are not authorized to update this course" });
    }

    // Update the course status
    const updatedCourse = await CourseModel.findByIdAndUpdate(
      courseId,
      { status: newStatus },
      { new: true } // Return the updated document
    );

    // final check
    if (!updatedCourse) {
      return res
        .status(404)
        .json({ message: "Course not found after update attempt" });
    }
    res.json(updatedCourse);
  } catch (error) {
    console.error("Error updating course status:", error);
    res.status(500).json({ message: error.message });
  }
});

// Delete a course
router.delete("/:id", async (req, res) => {
  try {
    const course = await CourseModel.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Authorization check: Ensure user is the instructor
    if (
      !req.session.user ||
      course.instructor.toString() !== req.session.user._id.toString()
    ) {
      return res
        .status(403)
        .json({ message: "You are not authorized to delete this course" });
    }

    const courseId = req.params.id;

    // Delete the associated document
    const documentDeletionResult = await deleteDocumentForCourse(courseId);
    if (documentDeletionResult?.message === "Document not found") {
      console.log(`No document found to delete for course ID: ${courseId}`);
    } else if (
      documentDeletionResult?.message === "Document deleted successfully"
    ) {
      console.log(`Associated document deleted for course ID: ${courseId}`);
    } else if (documentDeletionResult) {
      console.error(
        `Error deleting associated document for course ID: ${courseId}`,
        documentDeletionResult
      );
    }

    // Delete the course (now that authorization is confirmed)
    await CourseModel.findByIdAndDelete(courseId);

    return res.status(204).end();
  } catch (error) {
    //console.error("Error deleting course:", error);
    res.status(500).json({ message: error.message });
  }
});

// Add a student to a course (as instructor)
router.post("/:id/students", async (req, res) => {
  try {
    // Find the course to check instructor
    const course = await CourseModel.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Authorization (Instructor Match)
    if (
      !req.session.user ||
      course.instructor.toString() !== req.session.user._id.toString()
    ) {
      return res
        .status(403)
        .json({ message: "You are not authorized to modify this course" });
    }

    const { studentId } = req.body; // Get studentId from request body

    // Verify the studentId
    if (!(await UserModel.findById(studentId))) {
      return res.status(400).json({ message: "Invalid user." });
    }

    if (course.students.includes(studentId)) {
      return res
        .status(400)
        .json({ message: "Student already enrolled in this course." });
    }

    // Add the student to the course
    const updatedCourse = await CourseModel.findByIdAndUpdate(
      req.params.id,
      { $push: { students: studentId } },
      { new: true, runValidators: true }
    ).populate("students");

    if (!updatedCourse) {
      return res.status(500).json({ message: "Failed to update course" });
    }

    res.json(updatedCourse);
  } catch (error) {
    //console.error("Error adding student to course:", error);
    res.status(500).json({ message: error.message });
  }
});

// Remove a student from a course (instructor only)
router.delete("/:id/students", async (req, res) => {
  try {
    // Find the course to check instructor
    const course = await CourseModel.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Authorization Check (Instructor Match)
    if (
      !req.session.user ||
      course.instructor.toString() !== req.session.user._id.toString()
    ) {
      return res
        .status(403)
        .json({ message: "You are not authorized to modify this course" });
    }

    const { studentId } = req.body; // Get studentId from request body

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
      return res.status(500).json({ message: "Failed to update course" }); // More specific message
    }

    res.json(updatedCourse); // Send back the updated course
  } catch (error) {
    //console.error("Error removing student from course:", error);
    res.status(500).json({ message: error.message });
  }
});

// Allow a student to join a course if the Course status is Public
router.post("/:id/join", async (req, res) => {
  try {
    // Authentication: Check if user is logged in
    if (!req.session.user) {
      return res
        .status(401)
        .json({ message: "Unauthorized: Please sign in to join a course." });
    }

    const userId = req.session.user._id; // Get user ID from session
    const courseId = req.params.id; // Get course ID from params

    // Find the course
    const course = await CourseModel.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: "Course not found." });
    }
    // Check if the course is public
    if (course.visibility !== "Public") {
      return res.status(400).json({
        message: "This course is not public and cannot be joined directly.",
      });
    }

    // Check if the user is already enrolled
    if (
      course.students.includes(userId) ||
      course.instructor.toString() === userId
    ) {
      return res.status(409).json({
        message:
          "You cannot join this course as you are already enrolled or you are the instructor.",
      }); // 409 Conflict - Already enrolled or instructor
    }

    // Enroll the student in the course
    const updatedCourse = await CourseModel.findByIdAndUpdate(
      courseId,
      { $push: { students: userId } },
      { new: true, runValidators: true }
    ).populate("students"); // Populate students for response
    if (!updatedCourse) {
      return res.status(500).json({ message: "Failed to enroll in course." });
    }

    // update session data MIGHT NOT NEED
    // if (req.session.user.courses) {
    //   req.session.user.courses.push(courseId); // Add course ID to session courses array
    // } else {
    //   req.session.user.courses = [courseId]; // Initialize courses array in session if it doesn't exist
    // }
    // Respond with success (
    res.status(200).json({
      message: "Successfully enrolled in the course!",
      course: updatedCourse,
    });
  } catch (error) {
    //console.error("Error joining public course:", error);
    res.status(500).json({ message: error.message });
  }
});

export default router;
