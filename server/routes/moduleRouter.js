import { Router } from "express";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { getGridFSBucket } from "../db/dbConfig.js";
import multer from "multer";
import mongoose from "mongoose";
import mime from 'mime-types';
import { fileTypeFromBuffer } from 'file-type';

const router = Router();
const storage = multer.memoryStorage(); // temp storage in memory for buffering
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } }) //limit to 10MB per file
    .array('files', 5); // limit to 5 files at a time

const handleFileUpload = (req, res, next) => {
    upload(req, res, (err) => {
        if (err instanceof multer.MulterError) {
            if (err.code === "LIMIT_FILE_SIZE") {
                return res.status(400).json({ message: "A file exceeds the 10MB size limit." });
            }
            if (err.code === "LIMIT_UNEXPECTED_FILE") {
                return res.status(400).json({ message: "Too many files uploaded: max 5." });
            }
        } else if (err) {
            return res.status(500).json({ message: "File upload error.", error: err.message });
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

    if (!course)
        return res.status(404).json({ message: "Course not found" });
    next();
}

// Either uses courseId or announcementId, given that AT LEAST one is provided
async function isInstructor(req, res, next) {
    try {
        const { courseId, moduleId } = req.params; // Accepts either courseId or announcementId
        const userId = req.session.user._id;

        let course = null;

        // If courseId is provided, fetch the course directly
        if (courseId) {
            course = await CourseModel.findById(courseId);
        }
        // If moduleId is provided, fetch the announcement and its associated course
        else if (moduleId) {
            const module = await ModuleModel.findById(moduleId);
            if (module) {
                course = await CourseModel.findById(module.course);
            }
        }

        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        if (!course.instructor.equals(userId)) {
            return res.status(403).json({ message: "You are not authorized to modify announcements" });
        }

        next();
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Server error while verifying instructor status" });
    }
}

// Check if user is in a course EITHER as a student or instructor, given that courseId is given
async function inCourse(req, res, next) {
    try {
        const courseId = req.params.courseId;
        const userId = req.session.user._id;
        const course = await CourseModel.findById(courseId);

        // Check if the user is the instructor or a student in the course
        if (course.instructor.toString() === userId.toString() || course.students.includes(userId)) {
            return next();
        } else {
            return res.status(403).json({ message: "You are not authorized to access this course" });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
}

// POST: Create a new module in a course
router.post("/:courseId", isAuthenticated, courseExists, isInstructor, handleFileUpload, async (req, res) => {
    const { courseId } = req.params;
    const { title, description } = req.body;
    const course = await CourseModel.findById(courseId);
    const findDuplicateMod = await ModuleModel.findOne({
        title,
        course: courseId,
    });
    const bucket = getGridFSBucket();
    const moduleFiles = [];

    if (!title) {
        return res.status(404).json({ message: "Missing module title" });
    }
    else if (findDuplicateMod) return res.status(404).json({ message: `Module with title '${title}' already exists` });

    try {
        const module = new ModuleModel({
            title,
            description: description || "",
            course: courseId,
            materials: [],
            files: []
        });
        await module.save();

        if (req.files) {
            for (const file of req.files) {
                const { originalname, size, buffer } = file;

                // Determine content type
                let contentType = mime.lookup(originalname) || "application/octet-stream"; // Default to binary
                if (!contentType.startsWith("image/") && !contentType.startsWith("audio/") && !contentType.startsWith("video/") && contentType !== "application/pdf") {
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
                        contentType
                    },
                });

                await new Promise((resolve, reject) => {
                    uploadStream.end(buffer, (err) => {
                        if (err) reject(err);
                        else resolve();
                    });
                });

                const newFile = new FileModel({
                    fileName: originalname,
                    uploadedBy: req.session.user._id,
                    location: { type: "module", refId: module._id },
                    fileId: uploadStream.id, // GridFS file id
                });

                await newFile.save();
                moduleFiles.push(newFile._id);
            }

            module.files = moduleFiles;
            await module.save();
        }

        course.modules.push(module._id);
        await course.save();

        return res.status(201).json(module);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error creating module" });
    }
});

// GET: file for displaying
router.get("/files/view/:fileId", async (req, res) => {
    const { fileId } = req.params;
    const bucket = getGridFSBucket();

    try {
        // Stream file from GridFS
        const stream = bucket.openDownloadStream(new mongoose.Types.ObjectId(fileId));

        const file = await bucket.find({ _id: new mongoose.Types.ObjectId(fileId) }).next();
        if (!file || file.length === 0) {
            return res.status(404).json({ message: `View: File not found: ${fileId}` });
        }

        const contentType = file.metadata.contentType;

        // Set content-type and content-disposition for inline viewing
        res.set("Content-Type", contentType);
        res.set("Content-Disposition", "inline");

        // console.log("---", fileId);

        stream.on("error", () => res.status(404).json({ message: "File not found in GridFS" }));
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
        res.setHeader("Content-Disposition", `attachment; filename=${fileMetadata.filename}`);
        res.setHeader("Content-Type", fileMetadata.metadata.contentType || "application/octet-stream");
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

// GET: Get a single module by ID within a course
router.get("/:courseId/:moduleId", isAuthenticated, courseExists, inCourse, async (req, res) => {
    const { courseId, moduleId } = req.params;

    try {
        // Find the module
        const module = await ModuleModel.findOne({
            _id: moduleId,
            course: courseId,
        }).populate("files").populate({
            path: "materials.refId",
            refPath: "materials.type"  // Dynamically reference either Quiz or Assignment
        });

        if (!module) {
            return res.status(404).json({ message: "Module not found" });
        }

        // Convert files to URLs
        const moduleWithFileUrls = {
            ...module.toObject(),
            files: await Promise.all(
                module.files.map(async (file) => {
                    // Fetch the GridFS file document using fileId
                    const gridFSFile = await mongoose.connection.db
                        .collection("fs.files")
                        .findOne({ _id: file.fileId });

                    return {
                        _id: file._id,
                        fileId: file.fileId,
                        filename: gridFSFile.filename, // The filename from GridFS
                        contentType: gridFSFile.metadata.contentType,
                        url: `/api/modules/files/view/${file.fileId}`
                        // url: `/api/modules/files/download/${file.fileId}`
                    };
                })
            ),
        };

        return res.status(200).json(moduleWithFileUrls);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error retrieving module" });
    }
});

// GET: Get all modules in a course
router.get("/:courseId", isAuthenticated, courseExists, inCourse, async (req, res) => {
    const { courseId } = req.params;
    const bucket = getGridFSBucket();

    try {
        const modules = await ModuleModel.find({ course: courseId })
            .populate("files").populate({
                path: "materials.refId",
                refPath: "materials.type"  // Dynamically reference either Quiz or Assignment
            }
        );

        if(!modules) return res.status(404).json({message: "Get all: cannot find any modules"});

        const modulesWithFiles = await Promise.all(modules.map(async (module) => {
            const filesWithData = await Promise.all(
                module.files.map(async (file) => {
                    const gridFSFile = await mongoose.connection.db
                        .collection("fs.files")
                        .findOne({ _id: file.fileId });

                    return {
                        _id: file._id,
                        fileId: file.fileId,
                        filename: gridFSFile.filename, // The filename from GridFS
                        contentType: gridFSFile.metadata.contentType,
                        url: `/api/modules/files/view/${file.fileId}`
                        // url: `/api/modules/files/download/${file.fileId}`
                    };
                })
            );

            // Return the module with the file details included
            return {
                ...module.toObject(),
                files: filesWithData, // Add the file data (with GridFS details) to the module
            };
        }));

        return res.status(200).json(modulesWithFiles);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error retrieving modules" });
    }
});

// PATCH: Edit a module's information
router.patch("/:courseId/:moduleId", isAuthenticated, courseExists, isInstructor, async (req, res) => {
    const { courseId, moduleId } = req.params;
    const { title, description, materials } = req.body;

    try {
        const module = await ModuleModel.findOne({
            _id: moduleId,
            course: courseId,
        });

        if (!module) {
            return res.status(404).json({ message: "Module not found" });
        }

        module.title = title || module.title;
        module.description = description || module.description;

        await module.save();
        return res.status(200).json(module);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error updating module" });
    }
});

// PATCH: Add/replace files in the module
router.patch("/editFiles/:courseId/:moduleId", isAuthenticated, courseExists, isInstructor, handleFileUpload, async (req, res) => {
    const { courseId, moduleId, fileId } = req.params;

    try {
        const module = await ModuleModel.findOne({
            _id: moduleId,
            course: courseId,
        });

        if (!module) {
            return res.status(404).json({ message: "Add/replace file: Module not found" });
        }

        if (!req.files) return res.status(404).json({ message: "Add/replace file: no file uploaded." });
        const uploadedFiles = req.files;
        const bucket = getGridFSBucket();

        for (const file of uploadedFiles) {
            const existingFile = await FileModel.findOne({ fileName: file.originalname });

            // If file with the same name exists, replace it
            if (existingFile) {
                // console.log("---dupe file found");
                await bucket.delete(existingFile.fileId);

                module.files = module.files.filter(fileId => !fileId.equals(existingFile._id));

                await FileModel.deleteOne({ _id: existingFile._id });
            }

            const { originalname, size, buffer } = file;

            // Determine content type
            let contentType = mime.lookup(originalname) || "application/octet-stream"; // Default to binary
            if (!contentType.startsWith("image/") && !contentType.startsWith("audio/") && !contentType.startsWith("video/") && contentType !== "application/pdf") {
                const detectedType = await fileTypeFromBuffer(buffer);
                contentType = detectedType?.mime || "text/plain"; // Default to text for unknown types
            }

            // Upload file to GridFS
            const uploadStream = bucket.openUploadStream(originalname, {
                metadata: {
                    uploadedAt: new Date(),
                    size,
                    contentType
                }
            });

            await new Promise((resolve, reject) => {
                uploadStream.end(buffer, (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });

            const newFile = new FileModel({
                fileName: originalname,
                uploadedBy: req.session.user._id,
                location: { type: "module", refId: module._id },
                fileId: uploadStream.id, // GridFS file id
            });

            await newFile.save();
            module.files.push(newFile._id);
        }

        await module.save();
        return res.status(200).json(module);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error updating module" });
    }
});

// PATCH: Delete a file from a module
router.patch("/editFiles/:courseId/:moduleId/:fileId", isAuthenticated, courseExists, isInstructor, async (req, res) => {
    const { courseId, moduleId, fileId } = req.params;

    try {
        const module = await ModuleModel.findOne({
            _id: moduleId,
            course: courseId,
        });

        if (!module) {
            return res.status(404).json({ message: "Delete file: Module not found" });
        }

        const fileRef = module.files.find(file => file.toString() == fileId.toString());
        if (!fileRef) {
            return res.status(404).json({ message: "Delete file: File not found in module" });
        }

        const file = await FileModel.findOne({ _id: fileId });
        if (!file) return res.status(404).json({ message: "Delete file: file does not exist" });

        const bucket = getGridFSBucket();
        await bucket.delete(new mongoose.Types.ObjectId(file.fileId));

        module.files = module.files.filter(file => file.toString() !== fileId.toString());
        await FileModel.findByIdAndDelete(fileId);

        await module.save();
        return res.status(200).json({ message: "File deleted from module." });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error updating module" });
    }
});

// DELETE: Delete a module and associated files
router.delete("/:courseId/:moduleId", isAuthenticated, courseExists, isInstructor, async (req, res) => {
    const { courseId, moduleId } = req.params;
    const bucket = getGridFSBucket();

    try {
        const module = await ModuleModel.findOneAndDelete({
            _id: moduleId,
            course: courseId,
        });

        if (!module) {
            return res.status(404).json({ message: "Delete module: Module not found" });
        }

        const files = await FileModel.find({ "location.refId": moduleId });

        for (const file of files) {
            try {
                await bucket.delete(file.fileId); // Remove from GridFS
                await FileModel.deleteOne({ _id: file._id }); // Remove from FileSchema
            } catch (err) {
                console.error(`Error deleting file ${file.fileId}:`, err);
            }
        }

        const course = await CourseModel.findById(courseId);
        course.modules = course.modules.filter(
            (module) => !module.equals(moduleId)
        );
        await course.save();

        return res.status(200).json({ message: "Module deleted" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error deleting module" });
    }
});

// DELETE: Delete all modules and associated files in a course
router.delete("/:courseId", isAuthenticated, courseExists, isInstructor, async (req, res) => {
    const { courseId } = req.params;
    const bucket = getGridFSBucket();

    try {
        const modules = await ModuleModel.find({ course: courseId });

        if (modules.length == 0) {
            return res.status(404).json({ message: "No modules found in this course" });
        }

        const moduleIds = modules.map(mod => mod._id);
        const files = await FileModel.find({ "location.refId": { $in: moduleIds } });

        // Delete files from GridFS and FileSchema
        for (const file of files) {
            try {
                await bucket.delete(file.fileId);
                await FileModel.deleteOne({ _id: file._id });
            } catch (err) {
                console.error(`Error deleting file ${file.fileId}:`, err);
            }
        }

        await ModuleModel.deleteMany({ course: courseId });

        // Remove modules from the course
        const course = await CourseModel.findById(courseId);
        course.modules = [];
        await course.save();

        return res.status(200).json({ message: "All modules and files deleted" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error deleting all modules" });
    }
});

export default router;
