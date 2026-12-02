import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { optionalAuth, requireAuth, loadCourse, requireMember, requireInstructor } from "../../middleware/auth.js";
import { courseCreateLimit, storageGuard } from "../../lib/quotas.js";
import * as courses from "./courses.controller.js";
import { createCourseBody, updateCourseBody, statusBody, memberBody } from "./courses.schemas.js";

const router = Router();
["id", "userId"].forEach((p) => router.param(p, checkObjectId));

const signedIn = requireAuth();
const instructorOf = [signedIn, loadCourse("id"), requireInstructor];
// Anyone may read the summary of a Public+Published course; otherwise members only (401/403).
const memberOrOpen = (req, res, next) =>
  req.courseRole || courses.isOpen(req.course) ? next() : signedIn(req, res, () => requireMember(req, res, next));

router.post("/", signedIn, courseCreateLimit, storageGuard, validate({ body: createCourseBody }), courses.createCourse);
router.get("/enrolled", signedIn, courses.listEnrolled);
router.get("/public", optionalAuth, courses.listPublic);
router.get("/managing", signedIn, courses.listManaging);
router.get("/:id", optionalAuth, loadCourse("id"), memberOrOpen, courses.getCourse);
router.put("/:id", instructorOf, validate({ body: updateCourseBody }), courses.updateCourse);
router.put("/status/:id", instructorOf, validate({ body: statusBody }), courses.updateStatus);
router.delete("/:id", instructorOf, courses.removeCourse);
router.post("/:id/members", instructorOf, validate({ body: memberBody }), courses.addMember);
router.delete("/:id/members/:userId", instructorOf, courses.removeMember);
router.post("/:id/leave", signedIn, loadCourse("id"), requireMember, courses.leaveCourse);
router.post("/:id/join", requireAuth("Unauthorized: Please sign in to join a course."),
  loadCourse("id", { notFound: "Course not found." }), courses.joinCourse);

export default router;
