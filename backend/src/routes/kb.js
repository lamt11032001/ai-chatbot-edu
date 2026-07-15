/**
 * Knowledge Base endpoints
 * POST /api/kb/upload — upload text content to KB
 * POST /api/kb/query  — search KB
 * GET  /api/kb/list   — list all KB documents
 */
import { Router } from 'express';
import { asyncHandler, ValidationError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';
import { storeDocument, queryDocuments } from '../utils/supabase.js';

const router = Router();

// POST /api/kb/upload
// Body: { "content": "...", "title": "..." }
router.post('/upload', asyncHandler(async (req, res) => {
  const { content, title } = req.body;
  if (!content || !title) {
    throw new ValidationError('Thiếu content hoặc title');
  }
  const tenantId = req.tenant.id;
  logger.info({ tenantId, title, length: content.length }, 'KB upload');

  // Split content into chunks (1000 chars per chunk)
  const chunks = [];
  const chunkSize = 1000;
  for (let i = 0; i < content.length; i += chunkSize) {
    chunks.push(content.substring(i, i + chunkSize));
  }

  // Store each chunk
  const results = [];
  for (let i = 0; i < chunks.length; i++) {
    const r = await storeDocument(tenantId, title, chunks[i], i);
    results.push(r);
  }

  res.json({
    status: 'ok',
    tenant_id: tenantId,
    title,
    chunks: chunks.length,
    message: `Đã upload ${chunks.length} chunks vào knowledge base`,
  });
}));

// POST /api/kb/query
// Body: { "query": "lịch học toán 10", "limit": 5 }
router.post('/query', asyncHandler(async (req, res) => {
  const { query, limit = 5 } = req.body;
  if (!query) throw new ValidationError('Thiếu query');
  const tenantId = req.tenant.id;

  const results = await queryDocuments(tenantId, query, limit);
  res.json({
    status: 'ok',
    query,
    results,
    count: results.length,
  });
}));

// GET /api/kb/list
router.get('/list', asyncHandler(async (req, res) => {
  const tenantId = req.tenant.id;
  res.json({ status: 'ok', tenant_id: tenantId, message: 'List endpoint - coming soon' });
}));

export default router;
