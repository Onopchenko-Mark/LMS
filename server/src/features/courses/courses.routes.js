import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { optionalAuth, requireAuth, loadCourse, requireMember, requireInstructor } from "../../middleware/auth.js";
import * as courses from "./courses.controller.js";
import { createCourseBody, updateCourseBody, statusBody, studentBody } from "./courses.schemas.js";

const router = Router();
router.param("id", checkObjectId);

const signedIn = requireAuth();
const instructorOf = [signedIn, loadCourse("id"), requireInstructor];
// Anyone may read the summary of a Public+Published course; otherwise members only (401/403).
const memberOrOpen = (req, res, next) =>
  req.courseRole || courses.isOpen(req.course) ? next() : signedIn(req, res, () => requireMember(req, res, next));

router.post("/", signedIn, validate({ body: createCourseBody }), courses.createCourse);
router.get("/enrolled", signedIn, courses.listEnrolled);
router.get("/public", optionalAuth, courses.listPublic);
router.get("/managing", signedIn, courses.listManaging);
router.get("/:id", optionalAuth, loadCourse("id"), memberOrOpen, courses.getCourse);
router.put("/:id", instructorOf, validate({ body: updateCourseBody }), courses.updateCourse);
router.put("/status/:id", instructorOf, validate({ body: statusBody }), courses.updateStatus);
router.delete("/:id", instructorOf, courses.removeCourse);
router.post("/:id/students", instructorOf, validate({ body: studentBody }), courses.addStudent);
router.delete("/:id/students", instructorOf, validate({ body: studentBody }), courses.removeStudent);
router.post("/:id/join", requireAuth("Unauthorized: Please sign in to join a course."),
  loadCourse("id", { notFound: "Course not found." }), courses.joinCourse);

export default router;
