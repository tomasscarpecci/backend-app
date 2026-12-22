import { z } from 'zod';
import { objectIdSchema } from '../../shared/validation/objectId.schema';

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'name is required'),
  news: z.array(objectIdSchema).optional(),
  users: z.array(objectIdSchema).optional(),
});

export const updateCategorySchema = createCategorySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
