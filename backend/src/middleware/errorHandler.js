/**
 * Error handler middleware — catch-all cho async errors
 */
import { logger } from '../utils/logger.js';

// Wrapper cho async route handlers — tự catch promise rejections
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Global error handler (phải có 4 args để Express nhận biết)
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const isOperational = err.isOperational || false;

  // Log error
  if (statusCode >= 500) {
    logger.error({ err, path: req.path, method: req.method }, 'Unhandled error');
  } else {
    logger.warn({ err: err.message, path: req.path }, 'Operational error');
  }

  // Response
  res.status(statusCode).json({
    error: err.code || 'INTERNAL_ERROR',
    message: isOperational || statusCode < 500
      ? err.message
      : 'Đã có lỗi xảy ra, vui lòng thử lại sau.',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

// Custom error class
export class AppError extends Error {
  constructor(message, statusCode = 400, code = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

export class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} không tìm thấy`, 404, 'NOT_FOUND');
  }
}

export class ValidationError extends AppError {
  constructor(message) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

export class TenantError extends AppError {
  constructor(message = 'Tenant không hợp lệ') {
    super(message, 403, 'TENANT_ERROR');
  }
}

export class LLMError extends AppError {
  constructor(message) {
    super(message, 503, 'LLM_ERROR');
  }
}
