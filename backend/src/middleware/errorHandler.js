import { logger } from '../utils/logger.js';

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) logger.error({ err, path: req.path }, 'Unhandled error');
  else logger.warn({ err: err.message, path: req.path }, 'Operational error');
  res.status(statusCode).json({
    error: err.code || 'INTERNAL_ERROR',
    message: err.isOperational || statusCode < 500 ? err.message : 'Đã có lỗi xảy ra',
  });
};

export class AppError extends Error {
  constructor(message, statusCode = 400, code = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}
export class ValidationError extends AppError {
  constructor(m) { super(m, 400, 'VALIDATION_ERROR'); }
}
export class TenantError extends AppError {
  constructor(m = 'Tenant không hợp lệ') { super(m, 403, 'TENANT_ERROR'); }
}
