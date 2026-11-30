import { z } from "zod";

export const gradebookQuery = z.object({ format: z.enum(["json", "csv"], "Send format as json or csv.").default("json") });
