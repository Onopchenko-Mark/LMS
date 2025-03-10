import { Router } from "express";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { AnnouncementModel } from "../models/courseSchemas/announcementSchema.js";

const router = Router();

//middleware functions
function isAuthenticated(req, res, next) {
    if (!req.session.user)
        return res.status(401).json({ message: "Unauthorized: Please sign in." });
    next();
}

async function courseExists(req, res, next) {
    const course = await CourseModel.findById(req.params.id);

    //check if course exists
    if (!course)
        return res.status(404).json({ message: "Course not found" });
    next();
}

async function isInstructor(req, res, next) {
    const course = await CourseModel.findById(req.params.id);

    if (course.instructor.toString() != req.session.user._id.toString())
        return res.status(403).json({ message: "You are not authorized to modify announcements" });
    next();
}

async function inCourse(req, res, next) {
    try {
        const courseId = req.params.id;
        const userId = req.session.user._id;

        // Find the course by ID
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


async function announcementInCourse(req, res, next) {
    try {
      const { id: courseId, announcementId } = req.params;
  
      // Find the announcement by ID
      const announcement = await AnnouncementModel.findById(announcementId);
  
      // Check if the announcement exists
      if (!announcement)
        return res.status(404).json({ message: "Announcement not found" });
  
      // Check if the announcement's course matches the course ID from the parameters
      if (announcement.course.toString() !== courseId)
        return res.status(400).json({ message: "This announcement does not belong to the specified course" });
  
      next();
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: error.message });
    }
}

// Create a new announcement
router.post("/:id", isAuthenticated, courseExists, isInstructor, async (req, res) => {
    try {
        const { title, content, files } = req.body;
        const courseId = req.params.id;

        const newAnnouncement = new AnnouncementModel({
            title,
            postedBy: req.session.user._id,  // Use the logged-in user as the poster
            content,
            course: courseId,
            files,
        });

        await newAnnouncement.save();

        // Add the announcement to the course's announcements
        const course = await CourseModel.findById(courseId);
        course.announcements.push(newAnnouncement._id);
        await course.save();

        return res.status(201).json({ message: "Created announcement"});
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
});

// Get all announcements for a specific course
router.get("/all/:id", isAuthenticated, courseExists, inCourse, async (req, res) => {
    try {
        const { id: courseId } = req.params;

        // Find the course and populate the announcements
        const course = await CourseModel.findById(courseId).populate("announcements");

        res.status(200).json(course.announcements);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
});

// Edit an announcement
router.put("/edit/:id/:announcementId", isAuthenticated, courseExists, isInstructor, announcementInCourse, async (req, res) => {
    try {
        const { id: courseId, announcementId } = req.params;
        const { title, content, files } = req.body;
        const announcement = await AnnouncementModel.findById(announcementId);

        // Update announcement details
        announcement.title = title || announcement.title;
        announcement.content = content || announcement.content;
        announcement.files = files || announcement.files;
        announcement.updatedAt = Date.now(); // Update timestamp

        await announcement.save();

        res.status(200).json(announcement);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
});

// Delete an announcement
router.delete("/delete/:id/:announcementId", isAuthenticated, courseExists, isInstructor, announcementInCourse, async (req, res) => {
    try {
        const { id, announcementId } = req.params;

        // Remove the announcement from the associated course's announcements array
        const course = await CourseModel.findById(id);
        if (course) {
            course.announcements = course.announcements.filter(
                (ann) => ann.toString() !== announcementId
            );
            await course.save();
        }

        res.status(200).json({ message: "Announcement deleted successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
});

export default router;
