import { z } from 'zod';
import { objectIdSchema } from '../../shared/validation/objectId.schema';

const emptyStringToUndefined = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const isHttpUrl = (value: string): boolean => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const optionalResumenSchema = z.preprocess(
  emptyStringToUndefined,
  z.string().trim().max(400, 'resumen must be at most 400 characters').optional()
);

const optionalImagenUrlSchema = z.preprocess(
  emptyStringToUndefined,
  z
    .string()
    .trim()
    .refine(isHttpUrl, { message: 'imagenUrl must be a valid http or https URL' })
    .optional()
);

export const createNewSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(1, 'titulo is required')
    .max(200, 'titulo must be at most 200 characters'),
  contenido: z.string().trim().min(1, 'contenido is required'),
  resumen: optionalResumenSchema,
  imagenUrl: optionalImagenUrlSchema,
  fechaPublicacion: z.coerce.date({
    errorMap: () => ({ message: 'fechaPublicacion must be a valid date' }),
  }),
  fechaCreacion: z.coerce
    .date({
      errorMap: () => ({ message: 'fechaCreacion must be a valid date' }),
    })
    .optional(),
  category: objectIdSchema.optional(),
  editorial: objectIdSchema.optional(),
  tags: z.array(objectIdSchema).optional(),
  newTags: z
    .array(
      z
        .string()
        .trim()
        .min(1, 'tag name cannot be empty')
        .max(50, 'tag name must be at most 50 characters')
    )
    .optional(),
});

export const updateNewSchema = createNewSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type CreateNewInput = z.infer<typeof createNewSchema>;
export type UpdateNewInput = z.infer<typeof updateNewSchema>;

const optionalSearchSchema = z.preprocess(
  emptyStringToUndefined,
  z.string().trim().min(1, 'search must be a non-empty string').optional()
);

const categoriesQuerySchema = z.preprocess(
  (value) => {
    if (value === undefined) {
      return undefined;
    }
    if (typeof value === 'string') {
      return value.split(',').map((item) => item.trim());
    }
    if (Array.isArray(value)) {
      const normalized: unknown[] = [];
      for (const entry of value) {
        if (typeof entry !== 'string') {
          return value;
        }
        normalized.push(...entry.split(',').map((item) => item.trim()));
      }
      return normalized;
    }
    return value;
  },
  z
    .array(objectIdSchema)
    .min(1, 'categories must contain at least one valid ID')
    .transform((ids) => [...new Set(ids)])
    .optional()
);

export const newsQuerySchema = z.object({
  categoryId: objectIdSchema.optional(),
  editorialId: objectIdSchema.optional(),
  tagId: objectIdSchema.optional(),
  search: optionalSearchSchema,
  categories: categoriesQuerySchema,
});

export const relatedNewsQuerySchema = z.object({
  limit: z
    .string({ invalid_type_error: 'limit must be a valid integer' })
    .trim()
    .regex(/^\d+$/, 'limit must be a positive integer')
    .transform(Number)
    .refine((value) => value >= 1 && value <= 50, {
      message: 'limit must be between 1 and 50',
    })
    .optional(),
});

export type NewsQueryInput = z.infer<typeof newsQuerySchema>;
export type RelatedNewsQueryInput = z.infer<typeof relatedNewsQuerySchema>;