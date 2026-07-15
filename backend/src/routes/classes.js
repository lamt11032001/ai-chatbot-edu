/**
 * Classes endpoints — Quản lý lớp học + giáo viên
 * POST /api/classes          — Thêm lớp mới
 * GET  /api/classes/list     — Liệt kê tất cả lớp
 * POST /api/classes/query    — Tìm lớp theo query (tên GV, lớp, môn)
 * PUT  /api/classes/:id      — Cập nhật lớp
 * DELETE /api/classes/:id    — Xóa lớp
 */
import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, ValidationError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';
import getSupabase from '../utils/supabase.js';

const router = Router();

const classSchema = z.object({
  class_code: z.string().min(1),
  class_name: z.string().min(1),
  subject: z.string().default('Toán'),
  teacher_name: z.string().min(1),
  grade: z.string().optional(),
  schedule_days: z.string().optional(),
  schedule_time: z.string().optional(),
  schedule_ca: z.string().optional(),
  channel: z.string().default('ClassIn'),
  current_students: z.number().int().min(0).default(0),
  max_students: z.number().int().min(1).default(12),
  status: z.string().default('active'),
  price_per_session: z.number().int().default(120000),
  notes: z.string().optional(),
});

// POST /api/classes — Tạo lớp mới
router.post('/', asyncHandler(async (req, res) => {
  const parseResult = classSchema.safeParse(req.body);
  if (!parseResult.success) {
    throw new ValidationError(parseResult.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; '));
  }
  const tenantId = req.tenant.id;
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase not configured');

  const { data, error } = await sb.from('classes').insert({
    tenant_id: tenantId,
    ...parseResult.data,
  }).select('*').single();

  if (error) throw new Error(`Supabase: ${error.message}`);
  logger.info({ tenantId, classCode: data.class_code }, 'Class created');
  res.json({ status: 'ok', class: data });
}));

// GET /api/classes/list — Liệt kê tất cả lớp
router.get('/list', asyncHandler(async (req, res) => {
  const tenantId = req.tenant.id;
  const sb = getSupabase();
  if (!sb) return res.json({ status: 'ok', count: 0, classes: [] });

  const { data, error } = await sb.from('classes')
    .select('*')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Supabase: ${error.message}`);
  res.json({ status: 'ok', count: data.length, classes: data });
}));

// POST /api/classes/query — Tìm lớp theo query
router.post('/query', asyncHandler(async (req, res) => {
  const { query, limit = 5 } = req.body;
  if (!query) throw new ValidationError('Thiếu query');
  const tenantId = req.tenant.id;
  const sb = getSupabase();
  if (!sb) return res.json({ status: 'ok', results: [] });

  // ilike search trên teacher_name, class_name, class_code, grade
  const { data, error } = await sb.from('classes')
    .select('*')
    .eq('tenant_id', tenantId)
    .or(`teacher_name.ilike.%${query}%,class_name.ilike.%${query}%,class_code.ilike.%${query}%,grade.ilike.%${query}%`)
    .limit(limit);

  if (error) {
    logger.warn({ err: error.message }, 'Classes query failed');
    return res.json({ status: 'ok', results: [] });
  }
  res.json({ status: 'ok', query, results: data, count: data.length });
}));

// PUT /api/classes/:id — Cập nhật lớp
router.put('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const tenantId = req.tenant.id;
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase not configured');

  const updateData = { ...req.body };
  delete updateData.id;
  delete updateData.tenant_id;

  const { data, error } = await sb.from('classes')
    .update(updateData)
    .eq('id', id)
    .eq('tenant_id', tenantId)
    .select('*').single();

  if (error) throw new Error(`Supabase: ${error.message}`);
  logger.info({ classId: id }, 'Class updated');
  res.json({ status: 'ok', class: data });
}));

// DELETE /api/classes/:id — Xóa lớp
router.delete('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const tenantId = req.tenant.id;
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase not configured');

  const { error } = await sb.from('classes')
    .delete()
    .eq('id', id)
    .eq('tenant_id', tenantId);

  if (error) throw new Error(`Supabase: ${error.message}`);
  logger.info({ classId: id }, 'Class deleted');
  res.json({ status: 'ok', message: 'Đã xóa lớp' });
}));

export default router;
