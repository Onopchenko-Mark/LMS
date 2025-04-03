import { CourseModel } from "../models/courseSchemas/courseSchema.js";

/**
 * Middleware to check if a course exists by its ID
 *
 * @async
 * @param {Object} req - Express request object
 * @param {Object} req.params - Request parameters
 * @param {string} req.params.courseId - The ID of the course to check
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} Error response if course doesn't exist or there's an error
 * @throws {Error} If database operation fails
 *
 * @description
 * This middleware validates if a course exists in the database using the provided ID.
 * If the course exists, it attaches the course object to the request for use in subsequent middleware or route handlers.
 * If the course doesn't exist or an error occurs, it sends an appropriate error response.
 */
export default async function courseExists(req, res, next) {
  const { courseId } = req.params;

  if (!courseId) {
    return res.status(400).json({ message: "Missing course ID" });
  }

  try {
    const course = await CourseModel.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }
    req.course = course; // Attach the course to the request object
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal server error" });
  }

  next();
}
