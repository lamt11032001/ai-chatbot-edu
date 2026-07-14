#!/usr/bin/env bash
# Test bot sau khi chạy local
set -e
echo "=== Test 1: Health check ==="
curl -s http://localhost:3001/health | python3 -m json.tool
echo ""
echo "=== Test 2: Chat (canned fallback nếu chưa có API key) ==="
curl -s -X POST http://localhost:3001/api/chat \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: dev-tenant" \
  -d '{"message": "Xin chào"}' | python3 -m json.tool
echo ""
echo "=== Test 3: KB upload ==="
curl -s -X POST http://localhost:3001/api/kb/upload \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: dev-tenant" \
  -d '{"title": "Test", "content": "Trung tâm dạy Toán 6-12. Lịch học: Thứ 2-4-6 18h-20h."}' | python3 -m json.tool
echo ""
echo "=== Test 4: KB query ==="
curl -s -X POST http://localhost:3001/api/kb/query \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: dev-tenant" \
  -d '{"query": "lịch học"}' | python3 -m json.tool
