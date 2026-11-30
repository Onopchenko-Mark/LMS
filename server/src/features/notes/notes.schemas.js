import { z } from "zod";

const title = z.string("Send the title as text.").trim().max(200, "The title is at most 200 characters.");

export const createBody = z.object({ title: title.optional() });
export const updateBody = z.object({ title: title.min(1, "The title cannot be empty.") });
