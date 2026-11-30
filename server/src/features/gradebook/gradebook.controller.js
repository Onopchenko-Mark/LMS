import { staffGradebook, studentGrades, toCsv } from "./gradebook.service.js";

// ?format=csv downloads the same matrix as a spreadsheet.
export async function gradebook(req, res) {
  const book = await staffGradebook(req.course);
  if (req.valid.query.format === "json") return res.json(book);
  res.attachment(`gradebook-${req.course._id}.csv`).send(toCsv(book));
}

export const mine = async (req, res) => res.json(await studentGrades(req.course, req.user._id));
