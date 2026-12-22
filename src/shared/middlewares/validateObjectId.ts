import { NextFunction, Request, RequestHandler, Response } from 'express';
import { AppError } from '../errors/AppError';
import { isValidObjectId } from '../validation/objectId.schema';

export const validateObjectId =
  (paramName = 'id'): RequestHandler =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const value = req.params[paramName];

    if (typeof value !== 'string' || !isValidObjectId(value)) {
      next(AppError.badRequest('Invalid ID format'));
      return;
    }

    next();
  };
