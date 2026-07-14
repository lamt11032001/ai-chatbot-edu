import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, ValidationError } from '../middleware/errorHandler.js';
import { routeLLM } from '../llm/router.js';
import { logger } from '../utils/logger.js';
import { saveMessage } from '../utils/supabase.js';

const router = Router();

const chatSchema = z.object({
  message: z.string().min(1).max(2000),
  session_id: z.string().optional(),
  context: z.array(z.string()).optional().default([]),
  user_name: z.string().optional(),
});

router.post('/', asyncHandler(async (req, res) => {
  const parseResult = chatSchema.safeParse(req.body);
  if (!parseResult.success) {
    throw new ValidationError(parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
  }
  const { message, session_id, context, user_name } = parseResult.data;
  const tenantId = req.tenant.id;
  const requestId = req.tenant.requestId;

  logger.info({ requestId, tenantId, msg: message.substring(0, 50) }, 'Chat request');

  // Save user message to DB (best effort — không fail request nếu DB fail)
  await saveMessage(tenantId, session_id, 'user', message, null).catch(e => {
    logger.warn({ err: e.message }, 'Failed to save user message');
  });

  // Route qua LLM
  const result = await routeLLM({
    message,
    context,
    tenantId,
    sessionId: session_id,
    requestId,
  });

  // Save assistant reply to DB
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
    },
  });
}));

export default router;
