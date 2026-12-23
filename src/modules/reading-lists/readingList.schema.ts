import { z } from 'zod';
import { objectIdSchema } from '../../shared/validation/objectId.schema';

export const createReadingListSchema = z.object({
  name: z.string().trim().min(1, 'name is required'),
  user: objectIdSchema,
  news: z.array(objectIdSchema).optional(),
});

export const updateReadingListSchema = createReadingListSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type CreateReadingListInput = z.infer<typeof createReadingListSchema>;
export type UpdateReadingListInput = z.infer<typeof updateReadingListSchema>;
