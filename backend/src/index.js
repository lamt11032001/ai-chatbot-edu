/**
 * AI Chatbot EDU — Backend entry point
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
import classesRouter from './routes/classes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';

app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false, crossOriginEmbedderPolicy: false }));
app.use(compression());
app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev', {
  stream: { write: (msg) => logger.info(msg.trim()) },
}));

// Static files cho web widget
app.use('/widget', express.static(path.join(__dirname, '../../frontend/public')));

// Tenant context
app.use(tenantContext);

// Routes
app.use('/health', healthRouter);
app.use('/api/chat', chatRouter);
app.use('/api/kb', kbRouter);
app.use('/api/lead', leadRouter);
app.use('/api/classes', classesRouter);

app.get('/', (req, res) => {
  res.json({
    name: 'AI Chatbot EDU',
    version: '0.1.0',
    status: 'running',
    endpoints: {
      health: '/health',
      chat: 'POST /api/chat',
      kb_upload: 'POST /api/kb/upload',
      kb_query: 'POST /api/kb/query',
      lead: 'POST /api/lead',
      classes: 'POST /api/classes',
      widget: '/widget/mathx-demo.html',
    },
  });
});

app.use((req, res) => {
  res.status(404).json({ error: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found` });
});

app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`🤖 AI Chatbot EDU running on port ${PORT} (${NODE_ENV})`);
  logger.info(`   Health: http://localhost:${PORT}/health`);
  logger.info(`   Chat API: POST http://localhost:${PORT}/api/chat`);
  logger.info(`   Widget demo: http://localhost:${PORT}/widget/mathx-demo.html`);
});

process.on('SIGTERM', () => { logger.info('SIGTERM'); process.exit(0); });
process.on('SIGINT', () => { logger.info('SIGINT'); process.exit(0); });

export default app;
