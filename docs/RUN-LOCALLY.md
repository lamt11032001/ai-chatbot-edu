# Hướng dẫn chạy bot local

## Bước 1: Cài dependencies

```bash
cd ai-chatbot-edu
npm install
```

## Bước 2: Điền API keys

```bash
cp .env.example .env
# Mở file .env bằng notepad/VS Code và điền các keys:
#   GEMINI_API_KEY=...
#   GROQ_API_KEY=...
#   SUPABASE_URL=...
#   SUPABASE_ANON_KEY=...
#   SUPABASE_SERVICE_ROLE_KEY=...
```

## Bước 3: Setup database

1. Mở https://supabase.com → Dashboard → project của bạn
2. Menu trái → **SQL Editor** → **New Query**
3. Mở file `backend/db/schema.sql` → copy toàn bộ nội dung
4. Paste vào SQL Editor → click **Run**
5. Nếu thấy "Success. No rows returned" = OK

## Bước 4: Chạy bot

```bash
cd backend
npm run dev
```

Bot chạy tại http://localhost:3001

## Bước 5: Test

Mở browser, vào: http://localhost:3001/widget/chat-widget-demo.html

Test các câu:
- "Xin chào"
- "Cho em hỏi trung tâm dạy gì ạ?"
- "Lịch học lớp Toán 10 là gì?"
- "Học phí bao nhiêu?"

## Bước 6: Upload knowledge base

Để bot trả lời chính xác thông tin trung tâm, upload FAQ/tài liệu:

```bash
curl -X POST http://localhost:3001/api/kb/upload \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: toan-euler" \
  -d '{
    "title": "FAQ chung",
    "content": "Trung tâm Toán Euler dạy các lớp Toán 6-12. Lịch học: Thứ 2-4-6 (18h-20h) cho lớp 10-12, Thứ 3-5-7 (18h-20h) cho lớp 6-9. Học phí: 1.5 triệu/tháng. Địa chỉ: 123 Nguyễn Trãi, Thanh Xuân, Hà Nội. Hotline: 0123456789."
  }'
```

Sau đó test lại:
```bash
curl -X POST http://localhost:3001/api/kb/query \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: toan-euler" \
  -d '{"query": "lịch học toán 10"}'
```

→ Sẽ thấy kết quả từ KB.

## Troubleshooting

### Lỗi "Gemini API key not configured"
→ Bạn chưa điền `GEMINI_API_KEY` trong `.env`. Mở file .env và điền.

### Lỗi "ECONNREFUSED localhost:3001"
→ Backend chưa chạy. Chạy `cd backend && npm run dev` trước.

### Bot trả lời canned response
→ Tất cả LLM layers fail. Check:
  - `GEMINI_API_KEY` đúng chưa?
  - `GROQ_API_KEY` đúng chưa?
  - Ollama đang chạy? Test: `ollama list`

### Supabase connection failed
→ Check `SUPABASE_URL` và `SUPABASE_SERVICE_ROLE_KEY` đúng chưa?
→ Check schema.sql đã chạy chưa?

### Bot chậm
→ Free tier có latency cao. Thử:
  - Dùng Gemini cho latency thấp nhất (~1-2s)
  - Groq nhanh hơn (~500ms-1s)
  - Ollama local có thể chậm hơn tùy GPU
