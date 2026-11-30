import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { requireAuth, loadCourse, loadCourseVia, requireMember, requireInstructor } from "../../middleware/auth.js";
import { AnnouncementModel } from "../../../models/courseSchemas/announcementSchema.js";
import * as announcements from "./announcements.controller.js";
import { createBody, updateBody } from "./announcements.schemas.js";

const router = Router();
["courseId", "announcementId"].forEach((p) => router.param(p, checkObjectId));
router.use(requireAuth());
const ofAnnouncement = loadCourseVia(AnnouncementModel, "announcementId");

// Reads: course members. Writes: the course instructor.
router.get("/", announcements.listMine);
router.get("/all/:courseId", loadCourse(), requireMember, announcements.listForCourse);
router.post("/:courseId", loadCourse(), requireInstructor, validate({ body: createBody }), announcements.create);
router.delete("/all/:courseId", loadCourse(), requireInstructor, announcements.removeAll);
router.get("/:announcementId", ofAnnouncement, requireMember, announcements.get);
router.patch("/:announcementId", ofAnnouncement, requireInstructor, validate({ body: updateBody }), announcements.update);
router.delete("/:announcementId", ofAnnouncement, requireInstructor, announcements.remove);

export default router;
