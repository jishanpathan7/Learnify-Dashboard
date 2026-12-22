import * as z from "zod";

/**
 * Fields a creator may change through PATCH. Unknown keys are refused, so
 * `isPublished` can only change through the publish routes and their checks.
 */
export const courseUpdateSchema = z
  .object({
    title: z.string().min(1),
    description: z.string().min(1),
    imageUrl: z.string().min(1),
    categoryId: z.string().min(1),
    price: z.number().min(0),
  })
  .partial()
  .strict();

export const chapterUpdateSchema = z
  .object({
    title: z.string().min(1),
    description: z.string().min(1),
    isFree: z.boolean(),
    videoUrl: z.string().min(1),
  })
  .partial()
  .strict();

export const progressUpdateSchema = z.object({ isCompleted: z.boolean() });
