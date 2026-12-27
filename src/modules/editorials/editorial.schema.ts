import { z } from 'zod';
import { objectIdSchema } from '../../shared/validation/objectId.schema';

export const createEditorialSchema = z.object({
  nombreFantasia: z.string().trim().min(1, 'nombreFantasia is required'),
  cuil: z.string().trim().min(1, 'cuil is required'),
  razonSocial: z.string().trim().min(1, 'razonSocial is required'),
  news: z.array(objectIdSchema).optional(),
});

export const updateEditorialSchema = createEditorialSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type CreateEditorialInput = z.infer<typeof createEditorialSchema>;
export type UpdateEditorialInput = z.infer<typeof updateEditorialSchema>;

export const editorialQuerySchema = z.object({
  search: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().min(1, 'search must be a non-empty string').optional()
  ),
});

export type EditorialQueryInput = z.infer<typeof editorialQuerySchema>;
