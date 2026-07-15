/**
 * Supabase client + helpers
 */
import { createClient } from '@supabase/supabase-js';
import { logger } from './logger.js';

let supabaseAdmin = null;

function getSupabase() {
  if (!supabaseAdmin && process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    supabaseAdmin = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false } }
    );
  }
  return supabaseAdmin;
}

// Save a chat message
export async function saveMessage(tenantId, sessionId, role, content, metadata = null) {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb.from('chat_messages').insert({
    tenant_id: tenantId,
    session_id: sessionId,
    role,
    content,
    metadata,
  }).select('id').single();
  if (error) throw new Error(`Supabase saveMessage: ${error.message}`);
  return data;
}

// Store a KB document
export async function storeDocument(tenantId, title, content, chunkIndex = 0) {
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase not configured');
  const { data, error } = await sb.from('kb_documents').insert({
    tenant_id: tenantId,
    title,
    content,
    chunk_index: chunkIndex,
  }).select('id').single();
  if (error) throw new Error(`Supabase storeDocument: ${error.message}`);
  return data;
}

// Query KB by ilike search
export async function queryDocuments(tenantId, query, limit = 5) {
  const sb = getSupabase();
  if (!sb) return [];
  const cleanQuery = query.replace(/[?.,!@#$%^&*()]/g, '').trim().split(/\s+/).slice(0, 3).join(' ');
  const { data, error } = await sb
    .from('kb_documents')
    .select('id, title, content, chunk_index, created_at')
    .eq('tenant_id', tenantId)
    .or('content.ilike.%' + cleanQuery + '%,title.ilike.%' + cleanQuery + '%')
    .limit(limit);
  if (error) {
    logger.warn({ err: error.message }, 'KB query failed');
    return [];
  }
  return data || [];
}

// Get chat history for a session
export async function getChatHistory(tenantId, sessionId, limit = 50) {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from('chat_messages')
    .select('role, content, metadata, created_at')
    .eq('tenant_id', tenantId)
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true })
    .limit(limit);
  if (error) return [];
  return data || [];
}

// Get all chat messages for admin logs (across all sessions)
export async function getAllMessages(tenantId, limit = 200, offset = 0) {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from('chat_messages')
    .select('id, session_id, role, content, metadata, created_at')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) {
    logger.warn({ err: error.message }, 'getAllMessages failed');
    return [];
  }
  return data || [];
}

export default getSupabase;
