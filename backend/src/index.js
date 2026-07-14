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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Security
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(cors({
  origin: NODE_ENV === 'production' ? false : true,
  credentials: true,
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev', {
  stream: { write: (msg) => logger.info(msg.trim()) },
}));

// Static files cho web widget
app.use('/widget', express.static(path.join(__dirname, '../../frontend/public')));

// Tenant context (multi-tenancy)
app.use(tenantContext);

// Routes
app.use('/health', healthRouter);
app.use('/api/chat', chatRouter);
app.use('/api/kb', kbRouter);

// Root info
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
      widget: '/widget/chat-widget-demo.html',
    },
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found` });
});

// Error handler
app.use(errorHandler);

// Start
app.listen(PORT, () => {
  logger.info(`🤖 AI Chatbot EDU running on port ${PORT} (${NODE_ENV})`);
  logger.info(`   Health: http://localhost:${PORT}/health`);
  logger.info(`   Chat API: POST http://localhost:${PORT}/api/chat`);
  logger.info(`   Widget demo: http://localhost:${PORT}/widget/chat-widget-demo.html`);
});

process.on('SIGTERM', () => { logger.info('SIGTERM'); process.exit(0); });
process.on('SIGINT', () => { logger.info('SIGINT'); process.exit(0); });

export default app;
