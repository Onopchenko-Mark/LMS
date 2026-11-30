import { CourseModel } from "../../models/courseSchemas/courseSchema.js";
import { HttpError } from "../lib/http-error.js";
import { getCourseRole } from "../lib/courseRole.js";

// For routes with an anonymous view: sets req.user when signed in, never rejects.
export const optionalAuth = (req, res, next) => {
  req.user = req.session.user;
  next();
};

// 401 unless signed in; sets req.user = {_id, username} from the session.
export const requireAuth = (message = "Unauthorized: Please sign in.") => (req, res, next) => {
  if (!req.session.user) throw new HttpError(401, message);
  req.user = req.session.user;
  next();
};

// Socket.IO counterpart: a handshake without a signed-in session gets connect_error "unauthorized".
export const requireSocketAuth = (socket, next) =>
  next(socket.request.session?.user ? undefined : new Error("unauthorized"));

// Sets req.course and req.courseRole; also used by loaders outside this file (files).
export async function attachCourse(req, courseId, notFound = "Course not found") {
  req.course = await CourseModel.findById(courseId, "instructor tas students visibility status");
  if (!req.course) throw new HttpError(404, notFound);
  req.courseRole = getCourseRole(req.course, req.user?._id);
}

// Sets req.course and req.courseRole from req.params[param]; 404 when the course is missing.
export const loadCourse = (param = "courseId", { notFound } = {}) => async (req, res, next) => {
  await attachCourse(req, req.params[param], notFound);
  next();
};

// For routes keyed by a child id: the child goes to req.doc, then its course is loaded.
export const loadCourseVia = (Model, param) => async (req, res, next) => {
  req.doc = await Model.findById(req.params[param]);
  if (!req.doc) throw new HttpError(404, `${Model.modelName} not found`);
  await attachCourse(req, req.doc.course);
  next();
};

export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.courseRole)) throw new HttpError(403, "You do not have access to this course");
  next();
};
export const requireMember = requireRole("instructor", "ta", "student");
export const requireStaff = requireRole("instructor", "ta");
export const requireInstructor = requireRole("instructor");
