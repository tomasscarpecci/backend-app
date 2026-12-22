import { NotFoundError, UniqueConstraintViolationException } from '@mikro-orm/core';
import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError, ValidationErrorDetail } from '../errors/AppError';

interface MongoDuplicateLikeError {
  code?: number | string;
  keyPattern?: Record<string, unknown>;
  keyValue?: Record<string, unknown>;
  cause?: MongoDuplicateLikeError;
  driverException?: MongoDuplicateLikeError;
}

const getDuplicateKeySource = (err: unknown): MongoDuplicateLikeError | null => {
  if (!err || typeof err !== 'object') {
    return null;
  }

  const candidate = err as MongoDuplicateLikeError;
  if (candidate.code === 11000) {
    return candidate;
  }
  if (candidate.driverException?.code === 11000) {
    return candidate.driverException;
  }
  if (candidate.cause?.code === 11000) {
    return candidate.cause;
  }

  return null;
};

const buildDuplicateMessage = (source: MongoDuplicateLikeError | null): string => {
  const fields = source?.keyPattern
    ? Object.keys(source.keyPattern)
    : source?.keyValue
      ? Object.keys(source.keyValue)
      : [];

  if (fields.length > 0) {
    return `Duplicate value for field: ${fields.join(', ')}`;
  }

  return 'Resource already exists';
};

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json(
      err.errors ? { message: err.message, errors: err.errors } : { message: err.message }
    );
    return;
  }

  if (err instanceof ZodError) {
    const errors: ValidationErrorDetail[] = err.issues.map((issue) => ({
      path: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    res.status(400).json({ message: 'Validation error', errors });
    return;
  }

  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number }).status === 400 &&
    'body' in err
  ) {
    res.status(400).json({ message: 'Invalid JSON payload' });
    return;
  }

  if (err instanceof NotFoundError) {
    res.status(404).json({ message: err.message || 'Resource not found' });
    return;
  }

  const duplicateSource = getDuplicateKeySource(err);
  if (err instanceof UniqueConstraintViolationException || duplicateSource) {
    res.status(409).json({ message: buildDuplicateMessage(duplicateSource) });
    return;
  }

  if (err instanceof Error && (err.name === 'BSONError' || err.name === 'BSONTypeError')) {
    res.status(400).json({ message: 'Invalid ID format' });
    return;
  }

  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
};
