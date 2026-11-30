import { Router } from "express";
import { checkObjectId, validate } from "../../middleware/validate.js";
import { requireAuth, loadCourse, requireMember, requireInstructor } from "../../middleware/auth.js";
import { upload } from "../../middleware/upload.js";
import * as modules from "./modules.controller.js";
import { createBody, orderBody, updateBody } from "./modules.schemas.js";

const router = Router();
["courseId", "moduleId", "fileId"].forEach((p) => router.param(p, checkObjectId));
router.use(requireAuth());
const files = upload({ maxSize: 16 * 1024 * 1024 }).array("files", 5);
const member = [loadCourse(), requireMember];
const instructor = [loadCourse(), requireInstructor];

// Reads: course members. Writes: the course instructor; multer only runs after that check.
router.post("/:courseId", instructor, files, validate({ body: createBody }), modules.create);
router.get("/:courseId", member, modules.list);
router.delete("/:courseId", instructor, modules.removeAll);
router.patch("/editFiles/:courseId/:moduleId", instructor, modules.loadModule, files, modules.addFiles);
router.delete("/editFiles/:courseId/:moduleId/:fileId", instructor, modules.loadModule, modules.removeFile);
router.patch("/:courseId/order", instructor, validate({ body: orderBody }), modules.reorder);
router.get("/:courseId/:moduleId", member, modules.loadModule, modules.get);
router.patch("/:courseId/:moduleId", instructor, modules.loadModule, validate({ body: updateBody }), modules.update);
router.delete("/:courseId/:moduleId", instructor, modules.loadModule, modules.remove);

export default router;
