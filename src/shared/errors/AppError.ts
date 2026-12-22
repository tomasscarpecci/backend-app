export interface ValidationErrorDetail {
  path: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errors?: ValidationErrorDetail[];

  constructor(
    statusCode: number,
    message: string,
    errors?: ValidationErrorDetail[],
    isOperational = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.errors = errors;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  public static badRequest(message: string, errors?: ValidationErrorDetail[]): AppError {
    return new AppError(400, message, errors);
  }

  public static notFound(message: string): AppError {
    return new AppError(404, message);
  }

  public static conflict(message: string): AppError {
    return new AppError(409, message);
  }

  public static notImplemented(message = 'Not implemented'): AppError {
    return new AppError(501, message);
  }

  public static internal(message = 'Internal server error'): AppError {
    return new AppError(500, message, undefined, false);
  }
}
