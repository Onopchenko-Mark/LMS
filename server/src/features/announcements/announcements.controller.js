import { AnnouncementModel } from "../../../models/courseSchemas/announcementSchema.js";
import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { UserModel } from "../../../models/userSchema.js";
import { HttpError } from "../../lib/http-error.js";

// The course keeps an `announcements` id list (GET /api/courses/:id populates it); keep it in sync.
const syncCourse = (courseId, update) => CourseModel.updateOne({ _id: courseId }, update);

// Announcements of every course the caller belongs to, grouped by course id.
export async function listMine(req, res) {
  const me = req.user._id;
  const courses = await CourseModel.find({ $or: [{ instructor: me }, { tas: me }, { students: me }] }).distinct("_id");
  const list = await AnnouncementModel.find({ course: { $in: courses } }).sort({ _id: 1 });
  res.json(Object.groupBy(list, (a) => String(a.course)));
}

export async function listForCourse(req, res) {
  res.json(await AnnouncementModel.find({ course: req.course._id }).sort({ _id: 1 }));
}

export async function create(req, res) {
  // The session's username can be stale after a rename on another device; the database is current.
  const me = await UserModel.findById(req.user._id, "username");
  if (!me) throw new HttpError(404, "User not found.");
  const { _id } = await AnnouncementModel.create({ ...req.body, postedBy: me.username, course: req.course._id });
  await syncCourse(req.course._id, { $push: { announcements: _id } });
  res.status(201).json({ message: "Created announcement" });
}

export const get = (req, res) => res.json(req.doc);

export async function update(req, res) {
  res.json(await req.doc.set(req.body).save());
}

export async function remove(req, res) {
  await req.doc.deleteOne();
  await syncCourse(req.course._id, { $pull: { announcements: req.doc._id } });
  res.json({ message: "Announcement deleted successfully" });
}

export async function removeAll(req, res) {
  await AnnouncementModel.deleteMany({ course: req.course._id });
  await syncCourse(req.course._id, { $set: { announcements: [] } });
  res.json({ message: "All announcements deleted successfully" });
}
