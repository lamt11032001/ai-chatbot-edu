/**
 * Chat endpoint with auto KB search
 */
import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, ValidationError } from '../middleware/errorHandler.js';
import { routeLLM } from '../llm/router.js';
import { queryDocuments } from '../utils/supabase.js';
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
      parseResult.error.issues.map((i) => i.path.join('.') + ': ' + i.message).join('; ')
    );
  }

  const { message, session_id, context: passedContext, user_name } = parseResult.data;
  const tenantId = req.tenant.id;
  const requestId = req.tenant.requestId;

  logger.info({ requestId, tenantId, msg: message.substring(0, 50) }, 'Chat request');

  // Save user message (best effort)
  await saveMessage(tenantId, session_id, 'user', message, null).catch(e => {
    logger.warn({ err: e.message }, 'Failed to save user message');
  });

  // Load ALL KB docs for this tenant (small KB, no need to search)
  let context = passedContext || [];
  if (context.length === 0) {
    try {
      const sb = (await import('../utils/supabase.js')).default;
      const supabase = sb();
      if (supabase) {
        const { data } = await supabase
          .from('kb_documents')
          .select('title, content')
          .eq('tenant_id', tenantId);
        if (data && data.length > 0) {
          context = data.map(d => `[${d.title}] ${d.content}`);
          logger.info({ requestId, kbResults: data.length }, 'Loaded all KB docs');
        }
      }
    } catch (e) {
      logger.warn({ err: e.message }, 'KB load failed');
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
