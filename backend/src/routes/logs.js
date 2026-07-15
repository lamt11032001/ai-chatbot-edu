/**
 * Chat logs endpoints — để admin kiểm duyệt bot
 * GET  /api/logs/messages   — Lấy tất cả tin nhắn (phân trang)
 * GET  /api/logs/sessions   — Lấy danh sách sessions
 * GET  /api/logs/session/:id — Lấy tin nhắn của 1 session cụ thể
 * POST /api/logs/flag/:id   — Đánh dấu tin nhắn có vấn đề
 */
import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';
import getSupabase from '../utils/supabase.js';

const router = Router();

// GET /api/logs/messages?limit=200&offset=0
router.get('/messages', asyncHandler(async (req, res) => {
  const tenantId = req.tenant.id;
  const limit = parseInt(req.query.limit) || 200;
  const offset = parseInt(req.query.offset) || 0;
  const sb = getSupabase();
  if (!sb) return res.json({ status: 'ok', count: 0, messages: [] });

  const { data, error } = await sb.from('chat_messages')
    .select('id, session_id, role, content, metadata, created_at')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    logger.warn({ err: error.message }, 'logs/messages failed');
    return res.json({ status: 'ok', count: 0, messages: [] });
  }
  res.json({ status: 'ok', count: data.length, messages: data });
}));

// GET /api/logs/sessions — Lấy danh sách unique sessions + stats
router.get('/sessions', asyncHandler(async (req, res) => {
  const tenantId = req.tenant.id;
  const sb = getSupabase();
  if (!sb) return res.json({ status: 'ok', count: 0, sessions: [] });

  const { data, error } = await sb.from('chat_messages')
    .select('session_id, role, created_at')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false });

  if (error) return res.json({ status: 'ok', count: 0, sessions: [] });

  // Group by session_id
  const sessionsMap = new Map();
  for (const msg of data) {
    const sid = msg.session_id || 'unknown';
    if (!sessionsMap.has(sid)) {
      sessionsMap.set(sid, {
        session_id: sid,
        message_count: 0,
        user_messages: 0,
        bot_messages: 0,
        first_message: msg.created_at,
        last_message: msg.created_at,
      });
    }
    const s = sessionsMap.get(sid);
    s.message_count++;
    if (msg.role === 'user') s.user_messages++;
    else if (msg.role === 'assistant') s.bot_messages++;
    if (new Date(msg.created_at) < new Date(s.first_message)) s.first_message = msg.created_at;
    if (new Date(msg.created_at) > new Date(s.last_message)) s.last_message = msg.created_at;
  }

  const sessions = Array.from(sessionsMap.values()).slice(0, 100);
  res.json({ status: 'ok', count: sessions.length, sessions });
}));

// GET /api/logs/session/:id — Lấy tất cả tin nhắn của 1 session
router.get('/session/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const tenantId = req.tenant.id;
  const sb = getSupabase();
  if (!sb) return res.json({ status: 'ok', messages: [] });

  const { data, error } = await sb.from('chat_messages')
    .select('id, role, content, metadata, created_at')
    .eq('tenant_id', tenantId)
    .eq('session_id', id)
    .order('created_at', { ascending: true });

  if (error) return res.json({ status: 'ok', messages: [] });
  res.json({ status: 'ok', session_id: id, count: data.length, messages: data });
}));

// POST /api/logs/flag/:id — Đánh dấu tin nhắn có vấn đề
router.post('/flag/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const tenantId = req.tenant.id;
  const { flagged = true, flag_reason = '' } = req.body;
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase not configured');

  const { data, error } = await sb.from('chat_messages')
    .update({
      metadata: { flagged, flag_reason, flagged_at: new Date().toISOString() },
    })
    .eq('id', id)
    .eq('tenant_id', tenantId)
    .select('*').single();

  if (error) throw new Error(`Supabase: ${error.message}`);
  logger.info({ messageId: id, flagged }, 'Message flagged');
  res.json({ status: 'ok', message: 'Đã đánh dấu', data });
}));

export default router;
