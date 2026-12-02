import Delta from "quill-delta";
import { DocumentModel } from "../../../models/documentSchema.js";
import { logger } from "../../lib/logger.js";

// The authoritative copy of each open document, in this process only (like presence.js):
// docId -> { refs, ready, delta, version, base, saved, history, timer }. Every accepted change
// bumps `version`; `history` keeps the last HISTORY changes to transform late senders against.
const HISTORY = 500;
const SAVE_DELAY = 1000; // ms from an accepted change to its write
const states = new Map();

// Formats the editor registers (client/src/utils/editorFormats.ts); keep the two lists equal.
// "video" (an unsandboxed iframe to any URL) and "formula" are left out on purpose.
const EDITOR_FORMATS = [
  "align", "background", "blockquote", "bold", "code", "code-block", "color", "direction",
  "font", "header", "image", "indent", "italic", "link", "list", "script", "size", "strike",
  "underline",
];
// Attribute keys a change may carry: the formats plus those Quill's image keeps (a pasted <img>).
export const ATTRIBUTES = [...EDITOR_FORMATS, "alt", "height", "width"];
const allowed = new Set(ATTRIBUTES);

// The stored copy as the editor can render it. Older documents may hold embeds the editor no
// longer registers (Quill throws on those) or other attributes; both are dropped.
function editable(data) {
  const d = new Delta();
  for (const { insert, attributes } of data?.ops ?? []) {
    if (typeof insert !== "string" && typeof insert?.image !== "string") continue;
    const kept = Object.entries(attributes ?? {}).filter(([k]) => allowed.has(k));
    d.insert(typeof insert === "string" ? insert : { image: insert.image }, Object.fromEntries(kept));
  }
  return d;
}

// Quill documents always end with "\n"; "" (a new course document) and { ops: [] } become "\n".
function normalize(data) {
  const d = new Delta(data?.ops ?? []);
  const last = d.ops.at(-1);
  return typeof last?.insert === "string" && last.insert.endsWith("\n") ? d : d.insert("\n");
}

// Counts a user of docId and resolves with its state, loading it once.
export function acquire(docId) {
  let s = states.get(docId);
  if (!s) {
    s = { refs: 0, history: [], timer: null };
    s.ready = DocumentModel.findById(docId, "data version").lean().then((doc) => {
      s.delta = normalize(editable(doc?.data));
      s.version = s.base = s.saved = doc?.version ?? 0;
      return s;
    }).catch((err) => { states.delete(docId); throw err; });
    states.set(docId, s);
  }
  s.refs++;
  return s.ready;
}

export const get = (docId) => states.get(docId);

// Applies a change based on `version` and returns it transformed to the current copy, or null when
// it cannot be applied: older than the kept history, newer than the copy, or reaching past its end.
// refuse(next, current) may veto the resulting copy with a message, which is returned instead.
export function apply(docId, version, ops, refuse = () => null) {
  const s = states.get(docId);
  if (!s || version < s.base || version > s.version) return null;
  let op = new Delta(ops);
  for (const done of s.history.slice(version - s.base)) op = done.transform(op, true);
  if (op.reduce((n, o) => n + (o.retain ?? o.delete ?? 0), 0) > s.delta.length()) return null;
  const next = normalize(s.delta.compose(op));
  const refusal = refuse(next, s.delta);
  if (refusal) return refusal;
  s.delta = next;
  s.history.push(op);
  s.version++;
  if (s.history.length > HISTORY) { s.history.shift(); s.base++; }
  s.timer ??= setTimeout(() => flush(docId).catch((err) => logger.error(err)), SAVE_DELAY);
  return op;
}

// Writes the copy if it changed; an older write never replaces a newer one.
export async function flush(docId) {
  const s = states.get(docId);
  if (!s) return;
  clearTimeout(s.timer);
  s.timer = null;
  if (s.saved === s.version) return;
  const version = s.version;
  await DocumentModel.updateOne({ _id: docId, version: { $not: { $gte: version } } }, { data: { ops: s.delta.ops }, version });
  s.saved = Math.max(s.saved, version);
}

// Drops one user; the last one flushes and evicts the state.
export async function release(docId) {
  const s = states.get(docId);
  if (!s || --s.refs > 0) return;
  await flush(docId);
  if (s.refs === 0 && states.get(docId) === s) states.delete(docId);
}
