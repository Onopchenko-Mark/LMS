import { CourseModel } from "../../../models/courseSchemas/courseSchema.js";
import { DocumentModel } from "../../../models/documentSchema.js";
import { getCourseRole } from "../../lib/courseRole.js";
import { HttpError } from "../../lib/http-error.js";

const toNoteDto = ({ _id, title, updatedAt }) => ({ _id, title, updatedAt });

// The caller's own note while they are still a member of its course. Anything else, including
// someone else's note and the course document, is the same 404.
async function ownNote(req) {
  const note = await DocumentModel.findOne({ _id: req.params.id, kind: "note", owner: req.user._id }, "course title updatedAt");
  const course = note && (await CourseModel.findById(note.course, "instructor tas students"));
  if (!getCourseRole(course, req.user._id)) throw new HttpError(404, "Note not found");
  return note;
}

export async function list(req, res) {
  const notes = await DocumentModel.find({ course: req.course._id, kind: "note", owner: req.user._id }, "title updatedAt")
    .sort({ updatedAt: -1, _id: -1 }).lean();
  res.json(notes.map(toNoteDto));
}

export async function create(req, res) {
  const { title } = req.body;
  const note = await DocumentModel.create({
    course: req.course._id, kind: "note", owner: req.user._id, title: title || "Untitled note", data: { ops: [] },
  });
  res.status(201).json(toNoteDto(note));
}

export async function rename(req, res) {
  const note = await ownNote(req);
  note.title = req.body.title;
  await note.save();
  res.json(toNoteDto(note));
}

export async function remove(req, res) {
  await (await ownNote(req)).deleteOne();
  res.status(204).end();
}
