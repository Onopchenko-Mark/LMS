export default async function isInstructor(req, res, next) {
  if (!req.course.instructor.equals(req.session.user._id)) {
    return res.status(403).json({
      message: "Only an instructor of this course can perform this action",
    });
  }

  next();
}
