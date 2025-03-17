import { Router } from "express";
import mongoose from "mongoose";
import { ModuleModel } from "../models/courseSchemas/moduleSchema.js";
import { FileModel } from "../models/courseSchemas/fileSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { GridFSBucket } from "mongodb";

const router = Router();

// Create a GridFS bucket for storing files
// const conn = mongoose.connection;
// const bucket = new GridFSBucket(conn.db, {
//     bucketName: "files", // The name of the bucket to store the files
// });

/*
* Files and materials are WIP as of right now
*/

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

// POST: Create a new module in a course, only initializes material and files array.
// Will NOT add new materials or files to arrays. Use PATCH methods to add them.
router.post("/:courseId", isAuthenticated, courseExists, isInstructor, async (req, res) => {
    const { courseId } = req.params;
    const { title, description } = req.body;
    const course = await CourseModel.findById(courseId);
    const findDuplicateMod = await ModuleModel.findOne({
        title,
        course: courseId,
    });

    if(!title) {
        return res.status(404).json({ message: "Missing module title"});
    }
    else if(findDuplicateMod) return res.status(404).json({ message : `Module with title '${title}' already exists`});

    try {
        const module = new ModuleModel({
            title,
            description: description || "",
            course: courseId,
            materials: []
        });

        // Handle files if present in the request
        // if (req.files && req.files.length > 0) {
        //     const files = await Promise.all(
        //         req.files.map(async (file) => {
        //             // Store the binary file in GridFS
        //             const uploadStream = bucket.openUploadStream(file.originalname, {
        //                 contentType: file.mimetype,
        //             });
        //             fs.createReadStream(file.path).pipe(uploadStream);

        //             return new Promise((resolve, reject) => {
        //                 uploadStream.on("finish", () => {
        //                     // Save file metadata in the FileModel
        //                     const newFile = new FileModel({
        //                         filename: file.originalname,
        //                         size: file.size,
        //                         url: `/files/${uploadStream.id}`, // Store the GridFS file ID in the URL
        //                         mimetype: file.mimetype,
        //                         module: module._id,
        //                     });

        //                     newFile.save((err) => {
        //                         if (err) return reject(err);
        //                         resolve(newFile._id);
        //                     });
        //                 });

        //                 uploadStream.on("error", (err) => reject(err));
        //             });
        //         })
        //     );
        //     module.files = files;
        // }

        // Save the module
        await module.save();
        course.modules.push(module._id);
        await course.save();

        return res.status(201).json(module);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error creating module" });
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

        return res.status(200).json(module);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error retrieving module" });
    }
});

// GET: Get all modules in a course
router.get("/:courseId", isAuthenticated, courseExists, inCourse, async (req, res) => {
    const { courseId } = req.params;

    try {
        const modules = await ModuleModel.find({ course: courseId }).populate("files")
            .populate("files").populate({
                path: "materials.refId",
                refPath: "materials.type"  // Dynamically reference either Quiz or Assignment
            });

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

        // // Handle files if present in the request
        // if (req.files && req.files.length > 0) {
        //     // Delete existing files first (delete from GridFS and FileModel)
        //     await FileModel.deleteMany({ module: moduleId });

        //     // Store new files in GridFS
        //     const files = await Promise.all(
        //         req.files.map(async (file) => {
        //             const uploadStream = bucket.openUploadStream(file.originalname, {
        //                 contentType: file.mimetype,
        //             });
        //             fs.createReadStream(file.path).pipe(uploadStream);

        //             return new Promise((resolve, reject) => {
        //                 uploadStream.on("finish", () => {
        //                     const newFile = new FileModel({
        //                         filename: file.originalname,
        //                         size: file.size,
        //                         url: `/files/${uploadStream.id}`,
        //                         mimetype: file.mimetype,
        //                         module: module._id,
        //                     });

        //                     newFile.save((err) => {
        //                         if (err) return reject(err);
        //                         resolve(newFile._id);
        //                     });
        //                 });

        //                 uploadStream.on("error", (err) => reject(err));
        //             });
        //         })
        //     );
        //     module.files = files;
        // }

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

    try {
        const module = await ModuleModel.findOneAndDelete({
            _id: moduleId,
            course: courseId,
        });

        if (!module) {
            return res.status(404).json({ message: "Module not found" });
        }

        // // Delete associated files from GridFS
        // module.files.forEach((fileId) => {
        //     bucket.delete(new mongoose.Types.ObjectId(fileId), (err) => {
        //         if (err) {
        //             console.error(`Error deleting file with id ${fileId}:`, err);
        //         }
        //     });
        // });

        // // Delete associated files from the FileModel
        // await FileModel.deleteMany({ module: moduleId });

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

    try {
        const modules = await ModuleModel.find({ course: courseId });

        if (modules.length == 0) {
            return res.status(404).json({ message: "No modules found in this course" });
        }

        // // Delete associated files for all modules from GridFS
        // modules.forEach((module) => {
        //     module.files.forEach((fileId) => {
        //         bucket.delete(new mongoose.Types.ObjectId(fileId), (err) => {
        //             if (err) {
        //                 console.error(`Error deleting file with id ${fileId}:`, err);
        //             }
        //         });
        //     });
        // });

        // // Delete all modules and associated files
        // await FileModel.deleteMany({ module: { $in: modules.map((module) => module._id) } });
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

// // GET: Retrieve a file by its GridFS ID
// router.get("/files/:fileId", (req, res) => {
//     const { fileId } = req.params;

//     const downloadStream = bucket.openDownloadStream(new mongoose.Types.ObjectId(fileId));
//     downloadStream.on("data", (chunk) => {
//         res.write(chunk);
//     });
//     downloadStream.on("end", () => {
//         res.end();
//     });
//     downloadStream.on("error", (err) => {
//         res.status(500).json({ message: "Error retrieving file" });
//     });
// });

export default router;
