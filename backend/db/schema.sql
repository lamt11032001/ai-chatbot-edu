-- ============================================================
-- AI CHATBOT EDU — Database Schema
-- ============================================================
-- Chạy script này trong Supabase Dashboard → SQL Editor → New Query → Paste → Run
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

-- Indexes
CREATE INDEX IF NOT EXISTS idx_kb_documents_tenant ON kb_documents(tenant_id);
CREATE INDEX IF NOT EXISTS idx_kb_documents_tsv ON kb_documents USING gin(to_tsvector('simple', content));
CREATE INDEX IF NOT EXISTS idx_chat_messages_tenant ON chat_messages(tenant_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created ON chat_messages(created_at DESC);

-- Enable Row Level Security
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE kb_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies (using service_role bypasses RLS — app-level tenant isolation)
CREATE POLICY "Service role full access" ON tenants FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON kb_documents FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON chat_sessions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON chat_messages FOR ALL USING (true) WITH CHECK (true);

-- Insert default tenants
INSERT INTO tenants (id, name) VALUES
  ('dev-tenant', 'Development Tenant'),
  ('toan-euler', 'Trung tâm Toán Euler (Pilot)')
ON CONFLICT (id) DO NOTHING;

-- Full-text search function (used by KB query)
CREATE OR REPLACE FUNCTION search_kb(tenant TEXT, q TEXT, lim INT DEFAULT 5)
RETURNS TABLE(id UUID, title TEXT, content TEXT, chunk_index INT, rank REAL) AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id,
    d.title,
    d.content,
    d.chunk_index,
    ts_rank(to_tsvector('simple', d.content), plainto_tsquery('simple', q)) AS rank
  FROM kb_documents d
  WHERE d.tenant_id = tenant
    AND to_tsvector('simple', d.content) @@ plainto_tsquery('simple', q)
  ORDER BY rank DESC
  LIMIT lim;
END;
$$ LANGUAGE plpgsql;

-- Done!
