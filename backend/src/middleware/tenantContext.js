import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger.js';
import { TenantError } from './errorHandler.js';

// Whitelist tenant IDs — Tuần 4+: load từ DB
const VALID_TENANTS = new Set(['dev-tenant', 'toan-euler']);

export const tenantContext = (req, res, next) => {
  // Bỏ qua cho static files và health
  if (req.path.startsWith('/health') || req.path.startsWith('/widget') || req.path === '/') {
    return next();
  }
  const tenantId = req.headers['x-tenant-id'] || req.query.tenant_id || 'dev-tenant';
  if (!VALID_TENANTS.has(tenantId)) {
    logger.warn({ tenantId, ip: req.ip }, 'Invalid tenant attempt');
    return next(new TenantError(`Tenant "${tenantId}" không được phép`));
  }
  req.tenant = { id: tenantId, requestId: uuidv4() };
  res.setHeader('x-tenant-id', tenantId);
  res.setHeader('x-request-id', req.tenant.requestId);
  next();
};
