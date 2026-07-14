# AI Chatbot EDU

> AI chatbot CSKH multi-channel cho trung tâm đào tạo. Free 100%.

## Quick Start

```bash
# 1. Cài dependencies
npm install

# 2. Copy .env
cp .env.example .env
# Edit .env với API keys của bạn (xem docs/COLLECT-KEYS.md)

# 3. Setup database
# Mở Supabase Dashboard → SQL Editor → paste nội dung backend/db/schema.sql → Run

# 4. Chạy bot
cd backend && npm start

# Bot chạy tại http://localhost:3001
# Test: mở file frontend/public/chat-widget-demo.html trong browser
```

## Tech Stack

| Layer | Tech | Cost |
|---|---|---|
| LLM | Gemini + Groq + Ollama | Free |
| Backend | Node.js + Express | Free (Render) |
| Database | PostgreSQL + pgvector | Free (Supabase) |
| Frontend | Vanilla HTML/JS | Free |

## Documentation

- [Lấy API Keys](./docs/COLLECT-KEYS.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Kế hoạch 8 tuần (PDF)](./docs/Ke_hoach_8_tuan_AI_Chatbot.pdf)
