-- ============================================================
-- AI CHATBOT EDU — Database Schema (FULL)
-- ============================================================
-- Chạy script này trong Supabase Dashboard → SQL Editor → New Query → Run
-- Sau khi chạy: có 4 tables + RLS policies + 2 tenants mặc định
-- ============================================================

-- Tenants table
CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE
);

-- Knowledge base documents
CREATE TABLE IF NOT EXISTS kb_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  chunk_index INT DEFAULT 0,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat sessions
CREATE TABLE IF NOT EXISTS chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  channel TEXT DEFAULT 'web',
  user_external_id TEXT,
  user_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  session_id TEXT,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Leads table (cho MathX — capture SĐT PHHS)
CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  student_class TEXT,
  note TEXT,
  session_id TEXT,
  status TEXT DEFAULT 'new',
  source TEXT DEFAULT 'chatbot',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_kb_documents_tenant ON kb_documents(tenant_id);
CREATE INDEX IF NOT EXISTS idx_kb_documents_tsv ON kb_documents USING gin(to_tsvector('simple', content));
CREATE INDEX IF NOT EXISTS idx_chat_messages_tenant ON chat_messages(tenant_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created ON chat_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_tenant ON leads(tenant_id);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at DESC);

-- Enable Row Level Security
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE kb_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

-- Drop existing policies (nếu có) rồi tạo lại
DROP POLICY IF EXISTS "Service role full access" ON tenants;
DROP POLICY IF EXISTS "Service role full access" ON kb_documents;
DROP POLICY IF EXISTS "Service role full access" ON chat_sessions;
DROP POLICY IF EXISTS "Service role full access" ON chat_messages;
DROP POLICY IF EXISTS "Service role full access" ON leads;

CREATE POLICY "Service role full access" ON tenants FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON kb_documents FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON chat_sessions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON chat_messages FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON leads FOR ALL USING (true) WITH CHECK (true);

-- Insert default tenants
INSERT INTO tenants (id, name) VALUES
  ('dev-tenant', 'Development Tenant'),
  ('mathx', 'MATHX - Thích Học Toán'),
  ('toan-euler', 'Trung tâm Toán Euler (Pilot)')
ON CONFLICT (id) DO NOTHING;

-- Verify
SELECT 'Schema setup complete!' as message;
SELECT
  (SELECT COUNT(*) FROM tenants) as tenants_count,
  (SELECT COUNT(*) FROM kb_documents) as kb_count,
  (SELECT COUNT(*) FROM chat_messages) as messages_count,
  (SELECT COUNT(*) FROM leads) as leads_count;
