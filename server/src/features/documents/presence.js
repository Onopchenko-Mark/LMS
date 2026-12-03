// Who has which document open, in this process only: docId -> socketId -> {userId, username, cursorIndex}.
const docs = new Map();
const entries = (docId) => [...(docs.get(docId)?.values() ?? [])];
const count = (v) => (Number.isInteger(v) && v > 0 ? v : 0);

export function join(docId, socketId, { userId, username }) {
  if (!docs.has(docId)) docs.set(docId, new Map());
  docs.get(docId).set(socketId, { userId, username, cursorIndex: null });
}

export function leave(docId, socketId) {
  docs.get(docId)?.delete(socketId);
  if (docs.get(docId)?.size === 0) docs.delete(docId);
}

export function setCursor(docId, socketId, cursorIndex) {
  const entry = docs.get(docId)?.get(socketId);
  if (entry) entry.cursorIndex = cursorIndex;
}

// Renames every entry of a user; returns the ids of the documents whose entries changed.
export function rename(userId, username) {
  const changed = new Set();
  for (const [docId, byDoc] of docs)
    for (const e of byDoc.values())
      if (e.userId === userId && e.username !== username) {
        e.username = username;
        changed.add(docId);
      }
  return [...changed];
}

// One entry per user, however many sockets (tabs, devices) they have in the document.
export const users = (docId) => [
  ...new Map(entries(docId).map(({ userId, username }) => [userId, { userId, username }])).values(),
];
export const cursors = (docId) => entries(docId).filter((e) => e.cursorIndex !== null);

// Moves the other users' cursors behind an edit by the length the edit (Quill delta ops) adds.
export function shiftCursors(docId, socketId, ops) {
  let at = 0;
  for (const op of ops) {
    if (op.retain === undefined) break;
    at += count(op.retain);
  }
  const change = ops.reduce((n, op) => n + (typeof op.insert === "string" ? op.insert.length : op.insert ? 1 : 0) - count(op.delete), 0);
  for (const [id, e] of docs.get(docId) ?? [])
    if (id !== socketId && e.cursorIndex > at) e.cursorIndex = Math.max(at, e.cursorIndex + change);
}
