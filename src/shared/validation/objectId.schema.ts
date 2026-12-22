import { ObjectId } from '@mikro-orm/mongodb';
import { z } from 'zod';

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export const isValidObjectId = (value: string): boolean =>
  OBJECT_ID_REGEX.test(value) && ObjectId.isValid(value);

export const objectIdSchema = z
  .string()
  .trim()
  .refine(isValidObjectId, {
    message: 'Invalid ID format',
  });
