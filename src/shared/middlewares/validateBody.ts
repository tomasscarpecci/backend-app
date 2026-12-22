import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodSchema } from 'zod';
import { AppError, ValidationErrorDetail } from '../errors/AppError';

export const validateBody =
  <T>(schema: ZodSchema<T>): RequestHandler =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors: ValidationErrorDetail[] = result.error.issues.map((issue) => ({
        path: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      next(AppError.badRequest('Validation error', errors));
      return;
    }

    req.body = result.data;
    next();
  };
