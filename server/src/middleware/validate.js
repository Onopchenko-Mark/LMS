import { HttpError } from "../lib/http-error.js";
import { objectId } from "../lib/schemas.js";

// router.param callback: rejects malformed ObjectIds before any query runs.
export function checkObjectId(req, res, next, value) {
  if (!objectId.safeParse(value).success) throw new HttpError(400, "Invalid id");
  next();
}

// validate({params, query, body}) parses each part with zod (unknown keys are stripped) into
// req.valid (req.query is read-only in Express 5) and replaces req.body with the parsed body.
// A chain may call it more than once (params first, body after upload). ZodError -> 400.
export const validate = (schemas) => (req, res, next) => {
  req.valid ??= {};
  for (const [part, schema] of Object.entries(schemas)) req.valid[part] = schema.parse(req[part] ?? {});
  if (schemas.body) req.body = req.valid.body;
  next();
};
