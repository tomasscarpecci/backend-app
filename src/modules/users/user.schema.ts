import { z } from 'zod';
import { objectIdSchema } from '../../shared/validation/objectId.schema';

export const createUserSchema = z.object({
  Nombre: z.string().trim().min(1, 'Nombre is required'),
  Apellido: z.string().trim().min(1, 'Apellido is required'),
  Mail: z.string().trim().email('Invalid email format'),
  Clave: z.string().min(1, 'Clave is required'),
  newscategories: z.array(objectIdSchema).optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
