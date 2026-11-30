import { Router } from "express";
import { checkObjectId } from "../src/middleware/validate.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { AssignmentModel } from "../models/courseSchemas/assignmentSchema.js";
import { GradeModel } from "../models/courseSchemas/gradeSchema.js";
import { getGridFSBucket } from "../src/config/db.js";
import { toFileDto } from "../src/features/files/files.service.js";
import multer from "multer";
import mime from "mime-types";
import { fileTypeFromBuffer } from "file-type";

const router = Router();
["courseId", "assignmentId", "submissionId", "studentId"].forEach((p) => router.param(p, checkObjectId));
const storage = multer.memoryStorage(); // temp storage in memory for buffering
const upload = multer({ storage, limits: { fileSize: 16 * 1024 * 1024 }, defParamCharset: "utf8" }) //limit to 16MB per file
  .array("files", 5); // limit to 5 files at a time

const handleFileUpload = (req, res, next) => {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res
          .status(400)
          .json({ message: "A file exceeds the 16MB size limit." });
      }
      if (err.code === "LIMIT_UNEXPECTED_FILE") {
        return res
          .status(400)
          .json({ message: "Too many files uploaded: max 5." });
      }
    } else if (err) {
      return res
        .status(500)
        .json({ message: "File upload error.", error: err.message });
    }
    next();
  });
};

// check if user is logged in or not
function isAuthenticated(req, res, next) {
  if (!req.session.user)
    return res.status(401).json({ message: "Unauthorized: Please sign in." });
  next();
}

// Check if course exists in db, given that courseId is given
async function courseExists(req, res, next) {
  const course = await CourseModel.findById(req.params.courseId);

  if (!course) return res.status(404).json({ message: "Course not found" });
  next();
}

// Either uses courseId or assignmentId, given that AT LEAST one is provided
async function isInstructor(req, res, next) {
  try {
    const { courseId, assignmentId } = req.params; // Accepts either courseId or assignmentId
    const userId = req.session.user._id;

    let course = null;

    // If courseId is provided, fetch the course directly
    if (courseId) {
      course = await CourseModel.findById(courseId);
    }
    // If assignmentId is provided, fetch the assignment and its associated course
    else if (assignmentId) {
      const assignment = await AssignmentModel.findById(assignmentId);
      if (assignment) {
        course = await CourseModel.findById(assignment.course);
      }
    }

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    if (!course.instructor.equals(userId)) {
      return res
        .status(403)
        .json({ message: "You are not authorized to modify assignments." });
    }

    next();
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ message: "Server error while verifying instructor status" });
  }
}

// helper function to delete all submissions from an assignment
async function deleteGradesFromAssign(req, res, assignmentId) {
  const bucket = getGridFSBucket();

  try {
    const assignment = await AssignmentModel.findById(assignmentId);

    if (!assignment) {
      return res
        .status(404)
        .json({ message: "Delete assignment: assignment not found" });
    }

    const grades = await GradeModel.find({ assignment: assignmentId });

    // if (submissions.length == 0) {
    //   return res.status(404).json({
    //     message: "Deleting submissions: No assignment submissions found",
    //   });
    // }

    if (grades.length != 0) {
      const gradeIds = grades.map((grade) => grade._id);
      const files = await FileModel.find({
        "location.refId": { $in: gradeIds },
      });

      // Delete files from GridFS and FileSchema
      for (const file of files) {
        try {
          await bucket.delete(file.fileId);
          await FileModel.deleteOne({ _id: file._id });
        } catch (err) {
          console.error(`Error deleting file ${file.fileId}:`, err);
        }
      }

      await GradeModel.deleteMany({ assignment: assignmentId });
    }

    // Remove submissions from the assignment
    assignment.grades = [];
    await assignment.save();

    return "true";
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error deleting all submissions" });
  }
}

// GET: Get all submissions for a single assignment in a course
// instructor only
router.get(
  "/grades/:courseId/:assignmentId",
  isAuthenticated,
  courseExists,
  isInstructor,
  async (req, res) => {
    const { courseId, assignmentId } = req.params;

    try {
      const assignment = await AssignmentModel.findOne({
        _id: assignmentId,
        course: courseId,
      });

      if (!assignment) {
        return res
          .status(404)
          .json({ message: "Get grades: Assignment not found" });
      }

      const grades = await GradeModel.find({
        assignment: assignmentId,
        course: courseId,
      })
        .populate({
          path: "student",
          select: "username email",
        })
        .populate({
          path: "submissionFiles",
        })
        .populate({
          path: "feedbackFiles",
        });

      if (!grades) {
        return res
          .status(404)
          .json({ message: "Get grades: no grades found for this assignment" });
      }

      // The populated grades: assignment.grades holds bare ids (H8)
      return res.status(200).json(
        grades.map((grade) => ({
          ...grade.toObject(),
          submissionFiles: grade.submissionFiles.map(toFileDto),
          feedbackFiles: grade.feedbackFiles.map(toFileDto),
        }))
      );
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Error retrieving grades for assignments" });
    }
  }
);

// PATCH: Edit feedback files or add new feedback comment
// If grade was never created/submitted, create a new one
// Instructor only endpoint
router.patch(
  "/grades/:courseId/:assignmentId/:submissionId/:studentId",
  isAuthenticated,
  courseExists,
  isInstructor,
  handleFileUpload,
  async (req, res) => {
    const { courseId, assignmentId, submissionId, studentId } = req.params;
    const { feedbackComments } = req.body;

    try {
      const assignment = await AssignmentModel.findOne({
        _id: assignmentId,
        course: courseId,
      });

      if (!assignment) {
        return res
          .status(404)
          .json({ message: "Edit grade: Assignment not found" });
      }

      const grade = await GradeModel.findOne({
        _id: submissionId,
        assignment: assignmentId,
        course: courseId,
      });

      // if grade does not exist, create new grade
      if (!grade) {
        // console.log("---grade does not exist, creating new one");
        const grade = new GradeModel({
          submissionComments: "",
          feedbackComments,
          assignment: assignmentId,
          course: courseId,
          student: studentId,
          submissionFiles: [],
          feedbackFiles: [],
          submissionDate: new Date(),
          feedbackDate: new Date(),
        });
        await grade.save();
      }

      grade.feedbackComments = feedbackComments || grade.feedbackComments;
      grade.feedbackDate = new Date();

      if (req.files) {
        const uploadedFiles = req.files;
        const bucket = getGridFSBucket();

        for (const file of uploadedFiles) {
          const existingFile = await FileModel.findOne({
            _id: { $in: grade.feedbackFiles },
            filename: file.originalname,
            "location.refId": submissionId,
          });

          if (existingFile) {
            await bucket.delete(existingFile.fileId);

            grade.feedbackFiles = grade.feedbackFiles.filter(
              (fileId) => !fileId.equals(existingFile._id)
            );

            await FileModel.deleteOne({ _id: existingFile._id });
          }

          const { originalname, size, buffer } = file;

          // Determine content type
          let contentType =
            mime.lookup(originalname) || "application/octet-stream"; // Default to binary
          if (
            !contentType.startsWith("image/") &&
            !contentType.startsWith("audio/") &&
            !contentType.startsWith("video/") &&
            contentType !== "application/pdf"
          ) {
            const detectedType = await fileTypeFromBuffer(buffer);
            contentType = detectedType?.mime || "text/plain"; // Default to text for unknown types
          }

          // Upload file to GridFS
          const uploadStream = bucket.openUploadStream(originalname, {
            metadata: {
              uploadedAt: new Date(),
              size,
              contentType,
            },
          });

          await new Promise((resolve, reject) => {
            uploadStream.end(buffer, (err) => {
              if (err) reject(err);
              else resolve();
            });
          });

          const newFile = new FileModel({
            filename: originalname,
            uploadedBy: req.session.user._id,
            location: { type: "grade", refId: grade._id },
            fileId: uploadStream.id, // GridFS file id
          });

          await newFile.save();
          grade.feedbackFiles.push(newFile._id);
        }
      }

      await grade.save();
      return res.status(200).json(grade);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Error updating grade" });
    }
  }
);

// DELETE: Remove a submission only IF the student is not in the course
// students cannot remove their submission. can only edit it once submitted
router.delete(
  "/grades/:courseId/:assignmentId/:submissionId",
  isAuthenticated,
  courseExists,
  isInstructor,
  async (req, res) => {
    const { courseId, assignmentId, submissionId } = req.params;

    try {
      const course = await CourseModel.findById(courseId);
      const assignment = await AssignmentModel.findById(assignmentId);

      if (!assignment) {
        return res
          .status(404)
          .json({ message: "Delete submission: Assignment not found" });
      }

      const submission = await GradeModel.findOne({
        _id: submissionId,
        course: courseId,
        assignment: assignmentId,
      });

      if (!submission) {
        return res
          .status(404)
          .json({ message: "Delete submission: submission does not exist." });
      }

      // if student is still in the course, instructors CANNOT delete their submission
      if (course.students.includes(submission.student)) {
        return res.status(403).json({
          message:
            "Delete submission: student is still in this course, you are not authorized to delete.",
        });
      }

      const bucket = getGridFSBucket();

      // Delete associated submission files from GridFS
      const fileIds = submission.submissionFiles;
      for (const fileId of fileIds) {
        await FileModel.findOneAndDelete({ fileId }); // Remove file metadata
        await bucket.delete(fileId); // Remove file from GridFS
      }

      // Delete associated feedback files from GridFS
      fileIds = submission.feedbackFiles;
      for (const fileId of fileIds) {
        await FileModel.findOneAndDelete({ fileId }); // Remove file metadata
        await bucket.delete(fileId); // Remove file from GridFS
      }

      await GradeModel.findByIdAndDelete(submissionId);

      assignment.grades = assignment.grades.filter(
        (grade) => !grade.equals(submissionId)
      );
      await assignment.save();

      return res.status(200).json({ message: "Delete submission: success" });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Error deleting submission" });
    }
  }
);

// DELETE: delete all submissions FROM a student that is no longer in the course
router.delete(
  "/grades/:courseId/:studentId",
  isAuthenticated,
  courseExists,
  isInstructor,
  async (req, res) => {
    const { courseId, studentId } = req.params;

    try {
      const course = await CourseModel.findById(courseId);

      // if student is still in the course, instructors CANNOT delete their submission
      if (course.students.includes(studentId)) {
        return res.status(403).json({
          message:
            "Delete student submissions: student is still in this course, you are not authorized to delete.",
        });
      }

      const submissions = await GradeModel.find({
        student: studentId,
        course: courseId,
      });

      if (submissions.length == 0) {
        return res.status(401).json({
          message: "Delete student submissions: No submissions found.",
        });
      }

      const bucket = getGridFSBucket();

      const submissionIds = submissions.map((subm) => subm._id);
      const files = await FileModel.find({
        "location.refId": { $in: submissionIds },
      });

      // Delete files from GridFS and FileSchema
      for (const file of files) {
        try {
          await bucket.delete(file.fileId);
          await FileModel.deleteOne({ _id: file._id });
        } catch (err) {
          console.error(`Error deleting file ${file.fileId}:`, err);
        }
      }

      for (const submission of submissions) {
        const assignment = await AssignmentModel.findById(
          submission.assignment
        );

        if (assignment) {
          assignment.grades = assignment.grades.filter(
            (grade) => !grade.equals(submission._id)
          );
          await assignment.save(); // Save changes
        }
      }

      // Delete the submission record
      await GradeModel.deleteMany({ student: studentId });

      return res
        .status(200)
        .json({ message: "Delete student submissions: success" });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Error deleting submission" });
    }
  }
);

// DELETE: delete all grades of an assignment in a course and associated files
router.delete(
  "/gradesAll/:courseId/:assignmentId",
  isAuthenticated,
  courseExists,
  isInstructor,
  async (req, res) => {
    const { courseId, assignmentId } = req.params;
    const bucket = getGridFSBucket();

    try {
      const result = await deleteGradesFromAssign(req, res, assignmentId);
      if (result == "true") {
        return res
          .status(200)
          .json({ message: "All submissions and files deleted" });
      }

      return result;
    } catch (error) {
      console.error(error);
      return res.status(500).json({
        message: "Deleting all submissions: Error deleting all submissions",
      });
    }
  }
);

export default router;
