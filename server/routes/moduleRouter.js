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
const upload = multer({storage, limits: {fileSize: 10*1024*1024}}) //limit to 10MB per file
    .array('files', 5); // limit to 5 files at a time

// List of common code file extensions
const codeFileExtensions = [
    'py', 'js', 'java', 'cpp', 'c', 'rb', 'php', 'go', 'ts', 
    'html', 'css', 'sh', 'pl', 'swift', 'r', 'lua', 'ts'
];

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

// Helper function to convert stream to buffer
const streamToBuffer = (stream) => {
    return new Promise((resolve, reject) => {
        const chunks = [];
        stream.on('data', chunk => chunks.push(chunk));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', reject);
    });
};

async function getFileDataFromGridFS(bucket, fileId) {
    return new Promise((resolve, reject) => {
        const downloadStream = bucket.openDownloadStream(fileId);
        let fileData = [];

        // Collect the file data chunks
        downloadStream.on('data', (chunk) => {
            fileData.push(chunk);
        });

        // Resolve when the file is fully retrieved
        downloadStream.on('end', () => {
            resolve(Buffer.concat(fileData)); // Returning the full file data as a buffer
        });

        downloadStream.on('error', (err) => {
            reject(err);
        });
    });
}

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

    if(!title) {
        return res.status(404).json({ message: "Missing module title"});
    }
    else if(findDuplicateMod) return res.status(404).json({ message : `Module with title '${title}' already exists`});

    try {
        const module = new ModuleModel({
            title,
            description: description || "",
            course: courseId,
            materials: [],
            files: []
        });
        await module.save();

        if(req.files) {
            for (const file of req.files) {
                const { originalname, mimetype, size, buffer } = file;

                // Upload file to GridFS
                const uploadStream = bucket.openUploadStream(originalname, {
                    metadata: {
                        uploadedAt: new Date(),
                        size: size,
                        contentType: mimetype
                    },
                });

                await new Promise((resolve, reject) => {
                    uploadStream.end(buffer, (err) => {
                        if (err) reject(err);
                        else resolve();
                    });
                });

                const newFile = new FileModel({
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

// GET: Stream a file from GridFS for embedding
router.get("/files/:fileId", async (req, res) => {
    const { fileId } = req.params;
    const bucket = getGridFSBucket();

    try {
        // Stream file from GridFS
        const stream = bucket.openDownloadStream(new mongoose.Types.ObjectId(fileId));

        const file = await bucket.find({ _id: new mongoose.Types.ObjectId(fileId) }).toArray();
        if (!file || file.length === 0) {
            return res.status(404).json({ message: `File not found: ${fileId}` });
        }

        const fileMetadata = file[0];  // The first file metadata object
        const filename = fileMetadata.filename;  // Filename from the metadata

        // Ensure filename exists before proceeding
        if (!filename) {
            return res.status(400).json({ message: "File does not have a valid filename" });
        }

        // Get file extension to determine MIME type
        const fileExtension = filename.split('.').pop().toLowerCase();
        let contentType = mime.lookup(fileExtension);

        // If mime lookup fails, use file-type to detect based on content
        if (!contentType) {
            const buffer = await streamToBuffer(stream);  // Convert the stream to buffer for inspection
            const fileContentType = await fileTypeFromBuffer(buffer);
            if (fileContentType) {
                contentType = fileContentType.mime;
            }
        }
        // Set content-type as text/plain for common code files
        if (codeFileExtensions.includes(fileExtension)) {
            contentType = 'text/plain';
        }

        // Default to binary if no MIME type could be determined
        contentType = contentType || "application/octet-stream";

        // Set content-type and content-disposition for inline viewing
        res.set("Content-Type", contentType);
        res.set("Content-Disposition", "inline");

        console.log("---", fileId);

        stream.on("error", () => res.status(404).json({ message: "File not found in GridFS" }));
        stream.pipe(res);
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
                        url: `/api/modules/files/${file.fileId}`, // File access URL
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
        const modules = await ModuleModel.find({ course: courseId }).populate("files")
            .populate("files").populate({
                path: "materials.refId",
                refPath: "materials.type"  // Dynamically reference either Quiz or Assignment
            }
        );
        
        const modulesWithFileData = await Promise.all(modules.map(async (module) => {
            const filesWithData = await Promise.all(module.files.map(async (file) => {
                const fileData = await getFileDataFromGridFS(bucket, file.fileId); // Retrieve the file data from GridFS
                return {
                    ...file.toObject(), // Include file metadata
                    fileData: fileData.toString('base64') // Convert the file buffer to base64 string for the frontend
                };
            }));

            return {
                ...module.toObject(),
                files: filesWithData // Attach the file data to the module
            };
        }));

        return res.status(200).json(modules);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error retrieving modules" });
    }
});

// PATCH: Edit a module's information, or replace a file with the same name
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
            return res.status(404).json({ message: "Module not found" });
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
