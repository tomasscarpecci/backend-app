import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodType, ZodTypeDef } from 'zod';
import { AppError, ValidationErrorDetail } from '../errors/AppError';

export const validateQuery =
  <TOutput, TInput = unknown>(schema: ZodType<TOutput, ZodTypeDef, TInput>): RequestHandler =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      const errors: ValidationErrorDetail[] = result.error.issues.map((issue) => ({
        path: issue.path.join('.') || 'query',
        message: issue.message,
      }));
      next(AppError.badRequest('Validation error', errors));
      return;
    }

    req.query = result.data as unknown as Request['query'];
    next();
  };
