/**
 * Tenant context middleware — multi-tenancy isolation
 *
 * Mỗi request phải có header `x-tenant-id` (hoặc query param `tenant_id`).
 * Middleware sẽ attach tenant info vào req.tenant, dùng cho:
 *   - DB query isolation (Supabase RLS)
 *   - YAML config loading per-tenant
 *   - Analytics bucketing
 */
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger.js';
import { TenantError } from './errorHandler.js';

// Whitelist tenant IDs (tuần 4+: load từ DB)
// Tạm thời hardcode 1 tenant cho pilot
const VALID_TENANTS = new Set(['mathx', 
  'dev-tenant',
  'toan-euler', // pilot customer (tuần 5+)
]);

export const tenantContext = (req, res, next) => {
  // Bỏ qua cho health check
  if (req.path.startsWith('/health') || req.path.startsWith('/widget') || req.path === '/') {
    return next();
  }

  const tenantId = req.headers['x-tenant-id'] || req.query.tenant_id;

  if (!tenantId) {
    return next(new TenantError('Thiếu header x-tenant-id'));
  }

  if (!VALID_TENANTS.has(tenantId)) {
    logger.warn({ tenantId, ip: req.ip }, 'Invalid tenant attempt');
    return next(new TenantError(`Tenant "${tenantId}" không được phép truy cập`));
  }

  req.tenant = {
    id: tenantId,
    requestId: uuidv4(), // trace ID cho logging
  };

  // Attach vào response header cho debug
  res.setHeader('x-tenant-id', tenantId);
  res.setHeader('x-request-id', req.tenant.requestId);

  next();
};
