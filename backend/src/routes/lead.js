/**
 * Lead capture endpoint
 * POST /api/lead
 *
 * Body:
 *   { "name": "Nguyễn Văn A", "phone": "0912345678", "class": "Lớp 5", "note": "..." }
 *
 * Lưu lead vào Supabase + (tuần 3+) push vào Google Sheets
 */
import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, ValidationError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';
import getSupabase from '../utils/supabase.js';

const router = Router();

const leadSchema = z.object({
  name: z.string().min(1).max(100),
  phone: z.string().min(8).max(20),
  student_class: z.string().optional(),
  note: z.string().max(1000).optional(),
  session_id: z.string().nullish(),
});

router.post('/', asyncHandler(async (req, res) => {
  const parseResult = leadSchema.safeParse(req.body);
  if (!parseResult.success) {
    throw new ValidationError(
      parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
    );
  }

  const { name, phone, student_class, note, session_id } = parseResult.data;
  const tenantId = req.tenant.id;
  const requestId = req.tenant.requestId;

  logger.info({ requestId, tenantId, name, phone: phone.substring(0, 4) + '***', student_class }, 'Lead captured');

  // Save to Supabase (best effort)
  const sb = getSupabase();
  if (sb) {
    try {
      // Tạo table leads nếu chưa có (best effort — không fail nếu lỗi)
      const { data, error } = await sb.from('leads').insert({
        tenant_id: tenantId,
        name,
        phone,
        student_class: student_class || null,
        note: note || null,
        session_id: session_id || null,
        status: 'new',
        source: 'chatbot',
      }).select('id').single();

      if (error) {
        logger.warn({ err: error.message }, 'Failed to save lead to DB');
      } else {
        logger.info({ leadId: data.id }, 'Lead saved to DB');
      }
    } catch (err) {
      logger.warn({ err: err.message }, 'Lead save error');
    }
  }

  // TODO tuần 3+: push to Google Sheets

  res.json({
    status: 'ok',
    message: `Cảm ơn ${name}! Nhân viên tư vấn MathX sẽ liên hệ với anh/chị trong vòng 30 phút qua SĐT ${phone}.`,
    lead_id: requestId,
  });
}));

// GET /api/lead/list — list all leads (for admin demo)
router.get('/list', asyncHandler(async (req, res) => {
  const tenantId = req.tenant.id;
  const sb = getSupabase();
  if (!sb) {
    return res.json({ status: 'ok', leads: [], note: 'Supabase not configured' });
  }

  const { data, error } = await sb
    .from('leads')
    .select('id, name, phone, student_class, note, status, created_at')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    return res.json({ status: 'ok', leads: [], note: 'No leads table yet' });
  }

  res.json({ status: 'ok', count: data.length, leads: data });
}));

export default router;
