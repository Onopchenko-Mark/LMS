import { Router } from "express";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { AssignmentModel } from "../models/courseSchemas/assignmentSchema.js";
import { getGridFSBucket } from "../db/dbConfig.js";
import multer from "multer";
import mongoose from "mongoose";
import mime from "mime-types";
import { fileTypeFromBuffer } from "file-type";

const router = Router();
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

        const studentExists = course.students.includes(userId);

        if (studentExists) {
            return res
                .status(403)
                .json({ message: "You are not in this course." });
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

// POST: Create a new assignment in a course and add any files sent
// dueDate: String should be sent from frontend in format "YYYY-MM-DDTHH:MM:SS"
router.post("/:courseId",isAuthenticated,courseExists,isInstructor,handleFileUpload,async (req, res) => {
        const { courseId } = req.params;
        const { title, description, dueDate, total, weight } = req.body;
        const course = await CourseModel.findById(courseId);
        const findDupAssign = await AssignmentModel.findOne({
            title,
            course: courseId,
        });
        const bucket = getGridFSBucket();

        if (!title || !total) {
            return res.status(400).json({ message: "Missing assignment title or total mark." });
        } else if (findDupAssign)
            return res
                .status(409)
                .json({ message: `Assignment with title '${title}' already exists` });

        try {
            const assignment = new AssignmentModel({
                title,
                description: description || "",
                dueDate: dueDate ? new Date(dueDate+"+08:00") : undefined,
                course: courseId,
                total,
                weight: weight || 0,
                grades: [],
                files: [],
            });
            await assignment.save();
            // console.log(new Date(dueDate+"+08:00"));
            // console.log(new Date(dueDate));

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
router.get("/:courseId/:assignmentId",isAuthenticated,courseExists,inCourse,async (req, res) => {
        const { courseId, assignmentId } = req.params;

        try {
            const assignment = await AssignmentModel.findOne({
                _id: assignmentId,
                course: courseId,
            }).populate("files").populate("grades");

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
router.get("/:courseId",isAuthenticated,courseExists,inCourse,async (req, res) => {
        const { courseId } = req.params;

        try {
            const assignment = await AssignmentModel.find({ course: courseId })
                .populate("files").populate("grades");

            if (!assignment)
                return res
                    .status(404)
                    .json({ message: "Get all: cannot find any assignments" });

            const assignWithFiles = await Promise.all(
                assignment.map(async (assignm) => {
                    const filesWithData = await Promise.all(
                        assignm.files.map(async (file) => {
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
                    );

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
            return res.status(500).json({ message: "Error retrieving all assignments" });
        }
    }
);

// PATCH: Edit an assignment's information
router.patch(
    "/:courseId/:assignmentId",
    isAuthenticated,
    courseExists,
    isInstructor,
    async (req, res) => {
        const { courseId, assignmentId } = req.params;
        const { title, description, dueDate, total, weight } = req.body;
        // console.log(title, description, dueDate, total, weight);

        const findDupAssign = await AssignmentModel.findOne({
            title,
            course: courseId,
        });

        if (findDupAssign)
            return res
                .status(409)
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
            assignment.dueDate = dueDate ? new Date(dueDate) : assignment.dueDate;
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
                    "location.refId": assignmentId,  // Ensure it's within the same assignment
                });

                // If file with the same name exists, replace it
                if (existingFile) {
                    // console.log("---dupe file found");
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
            return res.status(500).json({ message: "Error updating assignment files" });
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
            return res.status(500).json({ message: "Error deleting assignment files" });
        }
    }
);

// DELETE: Delete an assignment and associated files
router.delete("/:courseId/:assignmentId",isAuthenticated,courseExists,isInstructor,async (req, res) => {
        const { courseId, assignmentId } = req.params;
        const bucket = getGridFSBucket();

        try {
            const assignment = await AssignmentModel.findOneAndDelete({
                _id: assignmentId,
                course: courseId,
            });

            if (!assignment) {
                return res
                    .status(404)
                    .json({ message: "Delete assignment: assignment not found" });
            }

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
            return res.status(500).json({ message: "Error deleting single assignment" });
        }
    }
);

// DELETE: Delete all assignments and associated files in a course
router.delete("/:courseId",isAuthenticated,courseExists,isInstructor,async (req, res) => {
        const { courseId } = req.params;
        const bucket = getGridFSBucket();

        try {
            const assignments = await AssignmentModel.find({ course: courseId });

            if (assignments.length == 0) {
                return res
                    .status(404)
                    .json({ message: "Deleting: No assignments found in this course" });
            }

            const assignmentIds = assignments.map((mod) => mod._id);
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

            return res.status(200).json({ message: "All assignments and files deleted" });
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: "Error deleting all assignments" });
        }
    }
);

/******************************************************************/
// student endpoints

// POST: Create an assignment submission on a student's end
router.post("/:courseId/:",isAuthenticated,courseExists,isStudent,handleFileUpload,async (req, res) => {
    const { courseId } = req.params;
    const { title, description, dueDate, total, weight } = req.body;
    const course = await CourseModel.findById(courseId);
    const findDupAssign = await AssignmentModel.findOne({
        title,
        course: courseId,
    });
    const bucket = getGridFSBucket();

    if (!title || !total) {
        return res.status(400).json({ message: "Missing assignment title or total mark." });
    } else if (findDupAssign)
        return res
            .status(409)
            .json({ message: `Assignment with title '${title}' already exists` });

    try {
        const assignment = new AssignmentModel({
            title,
            description: description || "",
            dueDate: dueDate ? new Date(dueDate+"-04:00") : undefined,
            course: courseId,
            total,
            weight: weight || 0,
            grades: [],
            files: [],
        });
        await assignment.save();
        // console.log(new Date(dueDate+"-04:00"));
        // console.log(new Date(dueDate));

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

        return res.status(201).json(assignment);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error creating assignment" });
    }
}
);

export default router;
