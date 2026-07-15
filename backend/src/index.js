/**
 * AI Chatbot EDU — Backend entry point
 * Tuần 1-2: Foundation + Core chat endpoint
 */
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import { logger } from './utils/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { tenantContext } from './middleware/tenantContext.js';
import healthRouter from './routes/health.js';
import chatRouter from './routes/chat.js';
import kbRouter from './routes/kb.js';
import leadRouter from './routes/lead.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';

// ---------- Security & parsing middleware ----------
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false, crossOriginEmbedderPolicy: false }));
app.use(compression());
app.use(cors({
  origin: NODE_ENV === 'production'
    ? [
        process.env.FRONTEND_URL,
        process.env.ADMIN_DASHBOARD_URL,
      ].filter(Boolean)
    : true, // allow all in dev
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ---------- Logging ----------
app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev', {
  stream: {
    write: (msg) => logger.info(msg.trim()),
  },
}));

// ---------- Tenant context (multi-tenancy) ----------
// Mọi request phải có header x-tenant-id (hoặc query param fallback)
app.use('/widget', express.static(path.join(__dirname, '../../frontend/public')));
app.use(tenantContext);

// ---------- Health check (must be before rate limit) ----------
app.use('/health', healthRouter);

// ---------- API routes ----------
app.use('/api/chat', chatRouter);
app.use('/api/kb', kbRouter);
app.use('/api/lead', leadRouter);

// ---------- 404 handler ----------
app.use((req, res) => {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// ---------- Global error handler ----------
app.use(errorHandler);

// ---------- Start server ----------
app.listen(PORT, () => {
  logger.info(`
╔══════════════════════════════════════════════════╗
║  AI Chatbot EDU — Backend                        ║
║  Port: ${PORT}                                     ║
║  Env:  ${NODE_ENV}                              ║
║  Tenant: ${process.env.DEFAULT_TENANT_ID || 'unset'}                            ║
╚══════════════════════════════════════════════════╝
  `);
});

// ---------- Graceful shutdown ----------
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});
process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully...');
  process.exit(0);
});

export default app;
