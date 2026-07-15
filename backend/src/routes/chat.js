/**
 * Chat endpoint with auto KB + classes loading
 */
import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, ValidationError } from '../middleware/errorHandler.js';
import { routeLLM } from '../llm/router.js';
import getSupabase from '../utils/supabase.js';
import { saveMessage } from '../utils/supabase.js';
import { logger } from '../utils/logger.js';

const router = Router();

const chatSchema = z.object({
  message: z.string().min(1).max(2000),
  session_id: z.string().nullish(),
  context: z.array(z.string()).optional().default([]),
  user_name: z.string().optional(),
});

router.post('/', asyncHandler(async (req, res) => {
  const parseResult = chatSchema.safeParse(req.body);
  if (!parseResult.success) {
    throw new ValidationError(
      parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
    );
  }

  const { message, session_id, context: passedContext, user_name } = parseResult.data;
  const tenantId = req.tenant.id;
  const requestId = req.tenant.requestId;

  logger.info({ requestId, tenantId, msg: message.substring(0, 50) }, 'Chat request');

  // Save user message
  await saveMessage(tenantId, session_id, 'user', message, null).catch(e => {
    logger.warn({ err: e.message }, 'Failed to save user message');
  });

  // Load ALL KB docs + classes for this tenant
  let context = passedContext || [];
  if (context.length === 0) {
    try {
      const supabase = getSupabase();
      if (supabase) {
        // Load KB (FAQ)
        const { data: kbData } = await supabase
          .from('kb_documents')
          .select('title, content')
          .eq('tenant_id', tenantId);
        if (kbData && kbData.length > 0) {
          context.push(...kbData.map(d => `[FAQ: ${d.title}] ${d.content}`));
          logger.info({ requestId, kbResults: kbData.length }, 'Loaded KB docs');
        }

        // Load classes (lớp học + GV)
        const { data: classData } = await supabase
          .from('classes')
          .select('*')
          .eq('tenant_id', tenantId)
          .eq('status', 'active');
        if (classData && classData.length > 0) {
          const classesStr = classData.map(c => {
            const slot = c.is_full ? 'DA FULL' : `Con ${c.max_students - c.current_students} cho`;
            return `[Lop: ${c.class_code}] ${c.class_name} - GV: ${c.teacher_name} - Khoi: ${c.grade || ''} - Lich: ${c.schedule_days || ''} ${c.schedule_time || ''} (${c.schedule_ca || ''}) - Hinh thuc: ${c.channel} - Si so: ${c.current_students}/${c.max_students} (${slot}) - Hoc phi: ${c.price_per_session}d/buoi${c.notes ? ' - Ghi chu: ' + c.notes : ''}`;
          }).join(' | ');
          context.push('[DANH SACH LOP HOC HIEN TAI] ' + classesStr);
          logger.info({ requestId, classResults: classData.length }, 'Loaded classes');
        }
      }
    } catch (e) {
      logger.warn({ err: e.message }, 'Context load failed');
    }
  }

  // Route qua LLM
  const result = await routeLLM({
    message,
    context,
    tenantId,
    sessionId: session_id,
    requestId,
  });

  // Save assistant reply
  await saveMessage(tenantId, result.sessionId, 'assistant', result.reply, {
    llm: result.llm,
    tokens_in: result.tokensIn,
    tokens_out: result.tokensOut,
    latency_ms: result.latencyMs,
  }).catch(e => {
    logger.warn({ err: e.message }, 'Failed to save assistant message');
  });

  logger.info({ requestId, llm: result.llm, ms: result.latencyMs }, 'Chat response sent');

  res.json({
    reply: result.reply,
    session_id: result.sessionId,
    meta: {
      llm: result.llm,
      tokens: result.tokensOut,
      latency_ms: result.latencyMs,
      request_id: requestId,
      kb_used: context.length > 0,
    },
  });
}));

export default router;
