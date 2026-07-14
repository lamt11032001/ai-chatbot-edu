# Architecture

## Design Philosophy
**Build 1 core, customize per khách bằng config — không phải code.**

## LLM Fallback Chain
1. Gemini 1.5 Flash (primary, free 15 req/min)
2. Groq Llama 3.1 8B (backup, free 30 req/min)
3. Ollama Qwen 2.5 7B local (emergency, free on GPU 3050)
4. Canned response (last resort, always <30s)

## Multi-tenancy
- Tenant isolation via header `x-tenant-id`
- Whitelist tenant IDs trong `tenantContext.js`
- PostgreSQL RLS trên Supabase (Tuần 4+)
- YAML config per tenant (Tuần 4+)

## API Endpoints

### Sẵn có (Tuần 1-2)
- `GET /health` — quick health check
- `GET /health/deep` — check all dependencies
- `POST /api/chat` — chat endpoint (main)
- `POST /api/kb/upload` — upload text to knowledge base
- `POST /api/kb/query` — search KB
- `GET /widget/chat-widget-demo.html` — demo chat UI

### Sắp có (Tuần 3+)
- `POST /webhook/facebook` — FB Messenger webhook
- `POST /webhook/zalo` — Zalo OA webhook
- `GET /api/admin/logs` — chat logs (realtime)
- `GET /api/admin/analytics` — KPI dashboard

## Deployment
- Backend: Render free + cron-job.org ping mỗi 10 phút (keep awake)
- Frontend (admin): Vercel free (Tuần 4+)
- Database: Supabase free (500MB)
- LLM: Gemini free + Groq free + Ollama local

## Database Schema
Xem `backend/db/schema.sql` — chạy script này trong Supabase Dashboard → SQL Editor.
