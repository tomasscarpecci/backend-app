import { z } from 'zod';
import { objectIdSchema } from '../../shared/validation/objectId.schema';

export const createNewSchema = z.object({
  titulo: z.string().trim().min(1, 'titulo is required'),
  contenido: z.string().trim().min(1, 'contenido is required'),
  resumen: z.string().trim().optional(),
  imagenUrl: z.string().trim().url('imagenUrl must be a valid URL').optional(),
  fechaPublicacion: z.coerce.date({
    errorMap: () => ({ message: 'fechaPublicacion must be a valid date' }),
  }),
  fechaCreacion: z.coerce.date({
    errorMap: () => ({ message: 'fechaCreacion must be a valid date' }),
  }),
  category: objectIdSchema.optional(),
  editorial: objectIdSchema.optional(),
  tags: z.array(objectIdSchema).optional(),
});

export const updateNewSchema = createNewSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type CreateNewInput = z.infer<typeof createNewSchema>;
export type UpdateNewInput = z.infer<typeof updateNewSchema>;
