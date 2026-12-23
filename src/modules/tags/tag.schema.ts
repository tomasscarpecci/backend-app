import { z } from 'zod';

export const createTagSchema = z.object({
  name: z.string().trim().min(1, 'name is required'),
});

export const updateTagSchema = createTagSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type CreateTagInput = z.infer<typeof createTagSchema>;
export type UpdateTagInput = z.infer<typeof updateTagSchema>;