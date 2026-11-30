import { Router } from "express";
import { checkObjectId } from "../src/middleware/validate.js";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { AssignmentModel } from "../models/courseSchemas/assignmentSchema.js";
import { GradeModel } from "../models/courseSchemas/gradeSchema.js";
import { getGridFSBucket } from "../src/config/db.js";
import multer from "multer";
import mongoose from "mongoose";
import mime from "mime-types";
import { fileTypeFromBuffer } from "file-type";

const router = Router();
["courseId", "assignmentId", "fileId", "submissionId", "studentId"].forEach((p) => router.param(p, checkObjectId));
const storage = multer.memoryStorage(); // temp storage in memory for buffering
const upload = multer({ storage, limits: { fileSize: 16 * 1024 * 1024 } }) //limit to 16MB per file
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

async function isStudent(req, res, next) {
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

    const studentExists = course.instructor == userId;

    if (studentExists) {
      return res
        .status(403)
        .json({ message: "You are not a student in this course." });
    }

    next();
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ message: "Server error while verifying student status" });
  }
}

// Check if user is in a course EITHER as a student or instructor, given that courseId is given
async function inCourse(req, res, next) {
  try {
    const courseId = req.params.courseId;
    const userId = req.session.user._id;
    const course = await CourseModel.findById(courseId);

    // Check if the user is the instructor or a student in the course
    if (
      course.instructor.toString() === userId.toString() ||
      course.students.includes(userId)
    ) {
      return next();
    } else {
      return res
        .status(403)
        .json({ message: "You are not authorized to access this course" });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
}

// Check if user is the owner of a submission given the submissionId, or not in course
async function isOwnerOrNotIn(req, res, next) {
  const { courseId, submissionId } = req.params;
  const userId = req.session.user._id;

  try {
    const submission = await GradeModel.findById(submissionId);
    const course = await CourseModel.findById(courseId);

    if (!submission) {
      return res
        .status(401)
        .json({ message: "AssignmentRouter: Submission does not exist." });
    }

    const inCourse = course.students.includes(userId);

    if (!inCourse) {
      next();
    } else if (submission.student != userId) {
      return res
        .status(403)
        .json({ message: "You are not authorized to edit this submission." });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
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

// helper function to check that the weights of the assignments in the course are < 100
async function checkAssignWeight(req, res, newWeight) {
  const { courseId } = req.params;
  try {
    const assignments = await AssignmentModel.find({ course: courseId });

    // Sum the weight of all assignments in the course
    const totalWeight = assignments.reduce((sum, assignment) => {
      return sum + (assignment.weight || 0);
    }, 0);

    if (parseInt(totalWeight) + parseInt(newWeight) > 100) {
      return res
        .status(400)
        .json({ message: "Total assignment weight cannot exceed 100." });
    }

    return "true";
  } catch (error) {
    console.log("Error checking assignment weights: ", error);
    return res
      .status(500)
      .json({ message: "Error checking assignment weights." });
  }
}

// POST: Create a new assignment in a course and add any files sent
router.post(
  "/:courseId",
  isAuthenticated,
  courseExists,
  isInstructor,
  handleFileUpload,
  async (req, res) => {
    const { courseId } = req.params;
    const { title, description, dueDate, total, weight } = req.body;
    const course = await CourseModel.findById(courseId);
    const findDupAssign = await AssignmentModel.findOne({
      title,
      course: courseId,
    });
    const validWeight = await checkAssignWeight(req, res, weight);
    const bucket = getGridFSBucket();

    // console.log(validWeight);

    if (!title || !total) {
      return res
        .status(401)
        .json({ message: "Missing assignment title or total mark." });
    } else if (findDupAssign) {
      return res
        .status(401)
        .json({ message: `Assignment with title '${title}' already exists` });
    } else if (total < 0 || weight < 0) {
      return res
        .status(401)
        .json({ message: "Total and weight cannot be negative." });
    } else if (validWeight != "true") {
      return validWeight;
    }

    try {
      const assignment = new AssignmentModel({
        title,
        description: description || "",
        dueDate: dueDate || "",
        course: courseId,
        total,
        weight: weight || 0,
        grades: [],
        files: [],
      });
      await assignment.save();

      if (req.files) {
        const assignFiles = [];
        for (const file of req.files) {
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
            // console.log("-----setting new contenttype...");
            const detectedType = await fileTypeFromBuffer(buffer);
            contentType = detectedType?.mime || "text/plain"; // Default to text for unknown types
          }

          // console.log("++++++final contenttype: ", contentType);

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
            location: { type: "assignment", refId: assignment._id },
            fileId: uploadStream.id, // GridFS file id
          });

          await newFile.save();
          assignFiles.push(newFile._id);
        }

        assignment.files = assignFiles;
        await assignment.save();
      }

      course.assignments.push(assignment._id);
      await course.save();

      //   console.log(assignment);
      return res.status(201).json(assignment);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Error creating assignment" });
    }
  }
);

// GET: file for displaying
router.get("/files/view/:fileId", async (req, res) => {
  const { fileId } = req.params;
  const bucket = getGridFSBucket();

  try {
    // Stream file from GridFS
    const stream = bucket.openDownloadStream(
      new mongoose.Types.ObjectId(fileId)
    );

    const file = await bucket
      .find({ _id: new mongoose.Types.ObjectId(fileId) })
      .next();
    if (!file || file.length === 0) {
      return res
        .status(404)
        .json({ message: `View: File not found: ${fileId}` });
    }

    const contentType = file.metadata.contentType;

    // Set content-type and content-disposition for inline viewing
    res.set("Content-Type", contentType);
    res.set("Content-Disposition", "inline");

    // console.log("---", fileId);

    stream.on("error", () =>
      res.status(404).json({ message: "File not found in GridFS" })
    );
    stream.pipe(res);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error retrieving file" });
  }
});

// GET: file for downloading
router.get("/files/download/:fileId", async (req, res) => {
  const { fileId } = req.params;
  const bucket = getGridFSBucket();

  try {
    // Convert fileId to ObjectId
    const fileObjectId = new mongoose.Types.ObjectId(fileId);

    // Find the file in GridFS
    const file = await bucket.find({ _id: fileObjectId }).toArray();

    if (!file || file.length === 0) {
      return res.status(404).json({ message: "Download: File not found" });
    }

    const fileMetadata = file[0]; // Get the first (and only) file object

    // Set the appropriate headers for downloading the file
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=${fileMetadata.filename}`
    );
    res.setHeader(
      "Content-Type",
      fileMetadata.metadata.contentType || "application/octet-stream"
    );
    res.setHeader("Content-Length", fileMetadata.length);

    // Create a readable stream to send the file as a download
    const downloadStream = bucket.openDownloadStream(fileMetadata._id);

    // Pipe the stream to the response
    downloadStream.pipe(res);

    // Handle stream errors
    downloadStream.on("error", (error) => {
      console.error(error);
      res.status(500).json({ message: "Error streaming the file" });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error retrieving file" });
  }
});

// GET: Get a single assignment by ID within a course
router.get(
  "/:courseId/:assignmentId",
  isAuthenticated,
  courseExists,
  inCourse,
  async (req, res) => {
    const { courseId, assignmentId } = req.params;

    try {
      const assignment = await AssignmentModel.findOne({
        _id: assignmentId,
        course: courseId,
      })
        .populate("files")
        .populate("grades");

      if (!assignment) {
        return res.status(404).json({ message: "Assignment not found" });
      }

      // Convert files to URLs
      const assignWithFiles = {
        ...assignment.toObject(),
        files: await Promise.all(
          assignment.files.map(async (file) => {
            // Fetch the GridFS file document using fileId
            const gridFSFile = await mongoose.connection.db
              .collection("fs.files")
              .findOne({ _id: file.fileId });

            return {
              _id: file._id,
              fileId: file.fileId,
              filename: gridFSFile.filename, // The filename from GridFS
              contentType: gridFSFile.metadata.contentType,
              url: `/api/assignments/files/view/${file.fileId}`,
              // url: `/api/assignments/files/download/${file.fileId}`
            };
          })
        ),
      };

      return res.status(200).json(assignWithFiles);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Error retrieving assignment" });
    }
  }
);

// GET: Get all assignments in a course
router.get(
  "/:courseId",
  isAuthenticated,
  courseExists,
  inCourse,
  async (req, res) => {
    const { courseId } = req.params;

    try {
      const assignment = await AssignmentModel.find({ course: courseId })
        .populate("files")
        .populate("grades");

      if (!assignment)
        return res
          .status(404)
          .json({ message: "Get all: cannot find any assignments" });

      const assignWithFiles = await Promise.all(
        assignment.map(async (assignm) => {
          const filesWithData = await Promise.all(
            assignm.files
              ? assignm.files.map(async (file) => {
                  const gridFSFile = await mongoose.connection.db
                    .collection("fs.files")
                    .findOne({ _id: file.fileId });

                  return {
                    _id: file._id,
                    fileId: file.fileId,
                    filename: gridFSFile.filename, // The filename from GridFS
                    contentType: gridFSFile.metadata.contentType,
                    url: `/api/assignments/files/view/${file.fileId}`,
                    // url: `/api/assignments/files/download/${file.fileId}`
                  };
                })
              : []
          );

          // console.log(filesWithData);

          // Return the assignment with the file details included
          return {
            ...assignm.toObject(),
            files: filesWithData, // Add the file data (with GridFS details) to the assignment
          };
        })
      );

      return res.status(200).json(assignWithFiles);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Error retrieving all assignments" });
    }
  }
);

// PATCH: Edit an assignment's information
router.patch(
  "/:courseId/:assignmentId",
  isAuthenticated,
  courseExists,
  isInstructor,
  handleFileUpload,
  async (req, res) => {
    const { courseId, assignmentId } = req.params;
    const { title, description, dueDate, total, weight } = req.body;
    let validWeight = "true";

    if (total < 0 || weight < 0) {
      return res
        .status(401)
        .json({ message: "Total and weight cannot be negative." });
    } else if (weight) {
      validWeight = await checkAssignWeight(req, res, weight);
    }

    if (validWeight != "true") {
      return validWeight;
    }
    // console.log(title, description, dueDate, total, weight);

    const findDupAssign = await AssignmentModel.findOne({
      title,
      course: courseId,
    });

    if (findDupAssign && findDupAssign._id != assignmentId)
      return res
        .status(401)
        .json({ message: `Assignment with title '${title}' already exists` });

    try {
      const assignment = await AssignmentModel.findOne({
        _id: assignmentId,
        course: courseId,
      });

      if (!assignment) {
        return res.status(404).json({ message: "Assignment not found" });
      }

      assignment.title = title || assignment.title;
      assignment.description = description || assignment.description;
      assignment.dueDate = dueDate || assignment.dueDate;
      assignment.total = total || assignment.total;
      assignment.weight = weight || assignment.weight;

      await assignment.save();
      return res.status(200).json(assignment);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Error updating assignment" });
    }
  }
);

// PATCH: Add/replace files in the assignment
router.patch(
  "/editFiles/:courseId/:assignmentId",
  isAuthenticated,
  courseExists,
  isInstructor,
  handleFileUpload,
  async (req, res) => {
    const { courseId, assignmentId, fileId } = req.params;

    try {
      const assignment = await AssignmentModel.findOne({
        _id: assignmentId,
        course: courseId,
      });

      if (!assignment) {
        return res
          .status(404)
          .json({ message: "Add/replace file: Assignment not found" });
      }

      if (!req.files)
        return res
          .status(404)
          .json({ message: "Add/replace file: no file uploaded." });

      const uploadedFiles = req.files;
      const bucket = getGridFSBucket();

      for (const file of uploadedFiles) {
        const existingFile = await FileModel.findOne({
          _id: { $in: assignment.files }, // Check only within this assignment's files
          filename: file.originalname, // Match by filename
          "location.refId": assignmentId, // Ensure it's within the same assignment
        });

        // If file with the same name exists, replace it
        if (existingFile) {
          // console.log("---dupe file found");
          // console.log(file.originalname, ", ", existingFile.filename);
          await bucket.delete(existingFile.fileId);

          assignment.files = assignment.files.filter(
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
          location: { type: "assignment", refId: assignment._id },
          fileId: uploadStream.id, // GridFS file id
        });

        await newFile.save();
        assignment.files.push(newFile._id);
      }

      await assignment.save();
      return res.status(200).json(assignment);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Error updating assignment files" });
    }
  }
);

// DELETE: Delete a file from an assignment
router.delete(
  "/editFiles/:courseId/:assignmentId/:fileId",
  isAuthenticated,
  courseExists,
  isInstructor,
  async (req, res) => {
    const { courseId, assignmentId, fileId } = req.params;

    try {
      const assignment = await AssignmentModel.findOne({
        _id: assignmentId,
        course: courseId,
      });

      if (!assignment) {
        return res
          .status(404)
          .json({ message: "Delete file: Assignment not found" });
      }

      const fileRef = assignment.files.find(
        (file) => file.toString() == fileId.toString()
      );
      if (!fileRef) {
        return res
          .status(404)
          .json({ message: "Delete file: File not found in assignment" });
      }

      const file = await FileModel.findOne({ _id: fileId });
      if (!file)
        return res
          .status(404)
          .json({ message: "Delete file: file does not exist" });

      const bucket = getGridFSBucket();
      await bucket.delete(new mongoose.Types.ObjectId(file.fileId));

      assignment.files = assignment.files.filter(
        (file) => file.toString() !== fileId.toString()
      );
      await FileModel.findByIdAndDelete(fileId);

      await assignment.save();
      return res.status(200).json({ message: "File deleted from assignment." });
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Error deleting assignment files" });
    }
  }
);

// DELETE: Delete an assignment and associated files
router.delete(
  "/:courseId/:assignmentId",
  isAuthenticated,
  courseExists,
  isInstructor,
  async (req, res) => {
    const { courseId, assignmentId } = req.params;
    const bucket = getGridFSBucket();

    try {
      const result = await deleteGradesFromAssign(req, res, assignmentId);
      if (result != "true") {
        return result;
      }

      const assignment = await AssignmentModel.findOneAndDelete({
        _id: assignmentId,
        course: courseId,
      });

      const files = await FileModel.find({ "location.refId": assignmentId });

      for (const file of files) {
        try {
          await bucket.delete(file.fileId); // Remove from GridFS
          await FileModel.deleteOne({ _id: file._id }); // Remove from FileSchema
        } catch (err) {
          console.error(`Error deleting file ${file.fileId}:`, err);
        }
      }

      const course = await CourseModel.findById(courseId);
      course.assignments = course.assignments.filter(
        (assignment) => !assignment.equals(assignmentId)
      );
      await course.save();

      return res.status(200).json({ message: "Assignment deleted" });
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Error deleting single assignment" });
    }
  }
);

// DELETE: Delete all assignments and associated files in a course
router.delete(
  "/:courseId",
  isAuthenticated,
  courseExists,
  isInstructor,
  async (req, res) => {
    const { courseId } = req.params;
    const bucket = getGridFSBucket();

    try {
      const assignments = await AssignmentModel.find({ course: courseId });

      if (assignments.length == 0) {
        return res
          .status(404)
          .json({ message: "Deleting: No assignments found in this course" });
      }

      const assignmentIds = assignments.map((assignment) => assignment._id);

      for (const assign of assignmentIds) {
        const result = await deleteGradesFromAssign(req, res, assign);

        if (result != "true") return result;
      }

      const files = await FileModel.find({
        "location.refId": { $in: assignmentIds },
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

      await AssignmentModel.deleteMany({ course: courseId });

      // Remove assignments from the course
      const course = await CourseModel.findById(courseId);
      course.assignments = [];
      await course.save();

      return res
        .status(200)
        .json({ message: "All assignments and files deleted" });
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Error deleting all assignments" });
    }
  }
);

/******************************************************************/
// submission endpoints

// POST: Create an assignment submission on a student's end
// Student only endpoint
router.post(
  "/submit/:courseId/:assignmentId",
  isAuthenticated,
  courseExists,
  isStudent,
  handleFileUpload,
  async (req, res) => {
    const { courseId, assignmentId } = req.params;
    const { submissionComments } = req.body;
    const studentId = req.session.user._id;
    const bucket = getGridFSBucket();

    try {
      const assignment = await AssignmentModel.findById(assignmentId);

      if (!assignment) {
        return res
          .status(404)
          .json({ message: "Submit: Assignment not found" });
      }

      const existingGrade = await GradeModel.findOne({
        assignment: assignmentId, // Check within the given assignment
        student: studentId, // Match the specific student
      });

      if (existingGrade) {
        return res.status(401).json({
          message:
            "Create submission: submission for this student already exists.",
        });
      }

      const submission = new GradeModel({
        submissionComments,
        feedbackComments: [],
        assignment: assignmentId,
        course: courseId,
        student: studentId,
        submissionFiles: [],
        feedbackFiles: [],
        submissionDate: new Date(),
        feedbackDate: new Date(), // Placeholder until feedback is given
      });
      await submission.save();

      if (req.files) {
        const submissionFiles = [];
        for (const file of req.files) {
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
            // console.log("-----setting new contenttype...");
            const detectedType = await fileTypeFromBuffer(buffer);
            contentType = detectedType?.mime || "text/plain"; // Default to text for unknown types
          }

          // console.log("++++++final contenttype: ", contentType);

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
            location: { type: "grade", refId: submission._id },
            fileId: uploadStream.id, // GridFS file id
          });

          await newFile.save();
          submissionFiles.push(newFile._id);
        }

        submission.submissionFiles = submissionFiles;
        await submission.save();
      }

      assignment.grades.push(submission._id);
      await assignment.save();

      return res.status(201).json(submission);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Error creating submission" });
    }
  }
);

// GET: get single submission for assignment
// student only
router.get(
  "/submit/:courseId/:assignmentId",
  isAuthenticated,
  courseExists,
  isStudent,
  async (req, res) => {
    const { courseId, assignmentId } = req.params;
    const studentId = req.session.user._id;

    try {
      const assignment = await AssignmentModel.findOne({
        _id: assignmentId,
        course: courseId,
      });

      if (!assignment) {
        return res
          .status(404)
          .json({ message: "Get single submission: Assignment not found" });
      }

      const grade = await GradeModel.findOne({
        student: studentId,
        assignment: assignmentId,
        course: courseId,
      })
        .populate({
          path: "submissionFiles",
        })
        .populate({
          path: "feedbackFiles",
        });

      if (!grade) {
        return res.status(404).json({
          message: "Get single submission: no grades found for this assignment",
        });
      }

      //submission files
      const submissionFilesWithData = await Promise.all(
        grade.submissionFiles.map(async (file) => {
          const gridFSFile = await mongoose.connection.db
            .collection("fs.files")
            .findOne({ _id: file.fileId });

          return {
            _id: file._id,
            fileId: file.fileId,
            filename: gridFSFile.filename,
            contentType: gridFSFile.metadata.contentType,
            url: `/api/assignments/files/view/${file.fileId}`,
          };
        })
      );

      //feedback files
      const feedbackFilesWithData = await Promise.all(
        grade.feedbackFiles.map(async (file) => {
          const gridFSFile = await mongoose.connection.db
            .collection("fs.files")
            .findOne({ _id: file.fileId });

          return {
            _id: file._id,
            fileId: file.fileId,
            filename: gridFSFile.filename,
            contentType: gridFSFile.metadata.contentType,
            url: `/api/assignments/files/view/${file.fileId}`,
          };
        })
      );

      return res.status(200).json({
        ...grade.toObject(),
        submissionFiles: submissionFilesWithData,
        feedbackFiles: feedbackFilesWithData,
      });
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Error retrieving grades for assignments" });
    }
  }
);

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

      // Process submission files in grades
      const gradesWithFiles = await Promise.all(
        assignment.grades.map(async (grade) => {
          const filesWithData = await Promise.all(
            grade.submissionFiles.map(async (file) => {
              const gridFSFile = await mongoose.connection.db
                .collection("fs.files")
                .findOne({ _id: file.fileId });

              return {
                _id: file._id,
                fileId: file.fileId,
                filename: gridFSFile?.filename || "Unknown",
                contentType:
                  gridFSFile?.metadata?.contentType ||
                  "application/octet-stream",
                url: `/api/assignments/files/view/${file.fileId}`,
              };
            })
          );

          // Process feedback files
          const feedbackFilesWithData = await Promise.all(
            grade.feedbackFiles.map(async (file) => {
              const gridFSFile = await mongoose.connection.db
                .collection("fs.files")
                .findOne({ _id: file.fileId });

              return {
                _id: file._id,
                fileId: file.fileId,
                filename: gridFSFile?.filename || "Unknown",
                contentType:
                  gridFSFile?.metadata?.contentType ||
                  "application/octet-stream",
                url: `/api/assignments/files/view/${file.fileId}`,
              };
            })
          );

          return {
            ...grade.toObject(),
            submissionFiles: filesWithData,
            feedbackFiles: feedbackFilesWithData,
          };
        })
      );

      return res.status(200).json(gradesWithFiles);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Error retrieving grades for assignments" });
    }
  }
);

// PATCH: Edit submission comments, add/replace files if there are any
// Student only endpoint, AND student is owner of submission
router.patch(
  "/submit/:courseId/:assignmentId/:submissionId",
  isAuthenticated,
  courseExists,
  isStudent,
  handleFileUpload,
  async (req, res) => {
    const { courseId, assignmentId, submissionId } = req.params;
    const { submissionComments } = req.body;

    try {
      const assignment = await AssignmentModel.findOne({
        _id: assignmentId,
        course: courseId,
      });

      if (!assignment) {
        return res
          .status(404)
          .json({ message: "Edit submission: Assignment not found" });
      }

      const submission = await GradeModel.findOne({
        _id: submissionId,
        assignment: assignmentId,
        course: courseId,
      });

      if (!submission) {
        return res
          .status(401)
          .json({ message: "Edit submission: Submission does not exist." });
      }

      if (req.session.user._id != submission.student) {
        return res.status(403).json({
          message: "Edit submission: You are not authorized to edit.",
        });
      }

      submission.submissionComments =
        submissionComments || submission.submissionComments;
      submission.submissionDate = new Date();

      if (req.files) {
        const uploadedFiles = req.files;
        const bucket = getGridFSBucket();

        for (const file of uploadedFiles) {
          const existingFile = await FileModel.findOne({
            _id: { $in: submission.submissionFiles }, // Check only within this submission's files
            filename: file.originalname, // Match by filename
            "location.refId": submissionId, // Ensure it's within the same submission
          });

          // If file with the same name exists, replace it
          if (existingFile) {
            // console.log("---dupe file found");
            // console.log(file.originalname, ", ", existingFile.filename);
            await bucket.delete(existingFile.fileId);

            submission.submissionFiles = submission.submissionFiles.filter(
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
            location: { type: "grade", refId: submission._id },
            fileId: uploadStream.id, // GridFS file id
          });

          await newFile.save();
          submission.submissionFiles.push(newFile._id);
        }
      }

      await submission.save();
      return res.status(200).json(submission);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Error updating assignment files" });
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

// DELETE: Delete files from a submission
// Student only endpoint, AND student is owner of submission
router.delete(
  "/submit/:courseId/:assignmentId/:submissionId/:fileId",
  isAuthenticated,
  courseExists,
  isStudent,
  async (req, res) => {
    const { courseId, assignmentId, submissionId, fileId } = req.params;

    try {
      const assignment = await AssignmentModel.findOne({
        _id: assignmentId,
        course: courseId,
      });

      if (!assignment) {
        return res
          .status(404)
          .json({ message: "Delete submission file: Assignment not found" });
      }

      const submission = await GradeModel.findOne({
        _id: submissionId,
        assignment: assignmentId,
        course: courseId,
      });

      if (!submission) {
        return res.status(401).json({
          message: "Delete submission file: Submission does not exist.",
        });
      }

      if (req.session.user._id != submission.student) {
        return res.status(403).json({
          message: "Delete submission file: You are not authorized to edit.",
        });
      }

      const fileRef = submission.submissionFiles.find(
        (file) => file.toString() == fileId.toString()
      );
      if (!fileRef) {
        return res.status(404).json({
          message: "Delete submission file: File not found in assignment",
        });
      }

      const file = await FileModel.findOne({ _id: fileId });
      if (!file)
        return res
          .status(404)
          .json({ message: "Delete submission file: file does not exist" });

      const bucket = getGridFSBucket();
      await bucket.delete(new mongoose.Types.ObjectId(file.fileId));

      submission.submissionFiles = submission.submissionFiles.filter(
        (file) => file.toString() !== fileId.toString()
      );
      await FileModel.findByIdAndDelete(fileId);

      await submission.save();
      return res.status(200).json({ message: "File deleted from submission." });
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Error deleting assignment files" });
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
