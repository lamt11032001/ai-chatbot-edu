/**
 * Health check endpoint
 * Được ping bởi:
 *   - UptimeRobot (monitoring)
 *   - cron-job.org (keep Render free tier awake — ping mỗi 10 phút)
 *   - Render itself (health check cho deployment)
 */
import { Router } from 'express';
import { logger } from '../utils/logger.js';

const router = Router();

router.get('/', (req, res) => {
  // Quick check — không query DB để tránh chậm
  res.json({
    status: 'ok',
    service: 'ai-chatbot-edu-backend',
    version: process.env.npm_package_version || '0.1.0',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    env: process.env.NODE_ENV || 'development',
    tenant: req.tenant?.id || null,
  });
});

// Deep health check — check dependencies (DB, LLM)
router.get('/deep', async (req, res) => {
  const checks = {
    gemini: false,
    groq: false,
    supabase: false,
    ollama: false,
  };

  // Check Gemini
  if (process.env.GEMINI_API_KEY) {
    checks.gemini = true;
  }

  // Check Groq
  if (process.env.GROQ_API_KEY) {
    checks.groq = true;
  }

  // Check Supabase
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    checks.supabase = true;
  }

  // Check Ollama (local)
  try {
    const ollamaUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const r = await fetch(`${ollamaUrl}/api/tags`, { signal: controller.signal });
    clearTimeout(timeout);
    checks.ollama = r.ok;
  } catch {
    checks.ollama = false;
  }

  const allOk = Object.values(checks).every(Boolean);
  res.status(allOk ? 200 : 503).json({
    status: allOk ? 'ok' : 'degraded',
    checks,
    timestamp: new Date().toISOString(),
  });
});

export default router;
