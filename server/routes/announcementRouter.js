import { Router } from "express";
import { CourseModel } from "../models/courseSchemas/courseSchema.js";
import { AnnouncementModel } from "../models/courseSchemas/announcementSchema.js";

const router = Router();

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
        const { courseId, announcementId } = req.params; // Accepts either courseId or announcementId
        const userId = req.session.user._id;
        
        let course = null;

        // If courseId is provided, fetch the course directly
        if (courseId) {
            course = await CourseModel.findById(courseId);
        } 
        // If announcementId is provided, fetch the announcement and its associated course
        else if (announcementId) {
            const announcement = await AnnouncementModel.findById(announcementId);
            if (announcement) {
                course = await CourseModel.findById(announcement.course);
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

async function announcementInCourse(req, res, next) {
    try {
      const { courseId, announcementId } = req.params;
  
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
router.post("/:courseId", isAuthenticated, courseExists, isInstructor, async (req, res) => {
    try {
        const { title, content, files } = req.body;
        const { courseId } = req.params;

        if(!title || !content) {
            return res.status(404).json({ message: "Missing title and content for announcement"});
        }

        const newAnnouncement = new AnnouncementModel({
            title,
            postedBy: req.session.user._id, // Use the logged-in user as the poster
            content,
            course: courseId,
            files,
        });

        await newAnnouncement.save();

        // Add the announcement to the course's announcements
        const course = await CourseModel.findById(courseId);
        course.announcements.push(newAnnouncement._id);
        await course.save();

        return res.status(201).json({ message: "Created announcement" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: error.message });
    }
});

// Get all announcements for courses the user is part of (either as instructor or as student)
router.get("/", isAuthenticated, async (req, res) => {
    try {
        const userId = req.session.user._id;

        // Get course IDs where the user is either an instructor or a student
        const courseIds = await CourseModel.distinct("_id", { // Use distinct bc it removes the "_id" key fields
            $or: [
                { instructor: userId },
                { students: userId }
            ]
        });

        if (!courseIds.length)
            return res.status(404).json({ message: "No courses found for this user." });

        // Find the announcements for each course we have retrieved earlier
        const announcements = await AnnouncementModel.find({ course: { $in: courseIds } });

        // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce 
        // passes accumulator variable back into function each time
        const announcementsByCourse = announcements.reduce((acc, announcement) => {
            const courseId = announcement.course.toString();
            if (!acc[courseId]) acc[courseId] = []; // if course is not in arr already, add it
            acc[courseId].push(announcement);       // append announcement to course
            return acc;
        }, {}); // function, initial value for acc

        return res.status(200).json(announcementsByCourse);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
});

// Get all announcements for a specific course
router.get("/all/:courseId", isAuthenticated, courseExists, inCourse, async (req, res) => {
    try {
        const { courseId } = req.params;
        const course = await CourseModel.findById(courseId).populate("announcements");

        return res.status(200).json(course.announcements);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: error.message });
    }
});

// Get single announcement by announcement id
router.get("/:announcementId", isAuthenticated, async (req, res) => {
    try {
        const announcementId = req.params.announcementId;
        const announcement = await AnnouncementModel.findById(announcementId);

        return res.status(200).json(announcement);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: error.message });
    }
});

// Edit an announcement
router.patch("/:announcementId", isAuthenticated, isInstructor, async (req, res) => {
    try {
        const announcementId = req.params.announcementId;
        const { title, content, files } = req.body;

        // Find the announcement by ID
        const announcement = await AnnouncementModel.findById(announcementId);

        if (!announcement) 
            return res.status(404).json({ message: "Announcement not found" });

        // Update announcement details
        announcement.title = title || announcement.title;
        announcement.content = content || announcement.content;
        announcement.files = files || announcement.files;
        announcement.updatedAt = Date.now(); // Update timestamp

        await announcement.save();

        return res.status(200).json(announcement);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: error.message });
    }
});

// Delete an announcement
router.delete("/:announcementId", isAuthenticated, isInstructor, async (req, res) => {
    try {
        const { announcementId } = req.params;

        // Find and delete the announcement
        const deletedAnnouncement = await AnnouncementModel.findByIdAndDelete(announcementId);

        if (!deletedAnnouncement) {
            return res.status(404).json({ message: "Announcement not found" });
        }

        // Remove from course schema as well
        const course = await CourseModel.findOne({ announcements: announcementId });
        if (!course) {
            return res.status(404).json({ message: "Course not found for this announcement" });
        }

        // Remove the announcement from the course's announcements array
        course.announcements = course.announcements.filter(ann => ann.toString() !== announcementId);
        await course.save();

        return res.status(200).json({ message: "Announcement deleted successfully" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: error.message });
    }
});


// Delete ALL announcements for a course
router.delete("/all/:courseId", isAuthenticated, courseExists, isInstructor, async (req, res) => {
    try {
        const { courseId } = req.params;
        const course = await CourseModel.findById(courseId);

        // Delete all announcements from the Announcement model
        await AnnouncementModel.deleteMany({ course: courseId });
        
        course.announcements = []; // Clear all announcements
        await course.save();

        return res.status(200).json({ message: "All announcements deleted successfully" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: error.message });
    }
});

export default router;
