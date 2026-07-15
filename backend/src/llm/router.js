/**
 * LLM Router — Fallback chain 3 lớp
 *
 * Layer 1 (Primary):   Gemini 1.5 Flash — free, tiếng Việt tốt, 15 req/phút
 * Layer 2 (Backup):    Groq Llama 3.1 8B — free, 30 req/phút, dùng khi Gemini hết quota
 * Layer 3 (Emergency): Ollama Qwen 2.5 7B local — không giới hạn, chạy trên GPU 3050
 * Layer 4 (Last):      Canned response — luôn có reply trong <30s
 *
 * Strategy: try primary, if fails → try backup, if fails → try local, if fails → canned.
 * Auto-detect quota exhaustion và LLM unavailability.
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';
import { logger } from '../utils/logger.js';
import { v4 as uuidv4 } from 'uuid';

// ---------- LLM clients (lazy init) ----------
let geminiClient = null;
let groqClient = null;

function getGeminiClient() {
  if (!geminiClient && process.env.GEMINI_API_KEY) {
    geminiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return geminiClient;
}

function getGroqClient() {
  if (!groqClient && process.env.GROQ_API_KEY) {
    groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groqClient;
}

// ---------- System prompt cho chatbot CSKH trung tâm đào tạo ----------
const SYSTEM_PROMPT = `Bạn là trợ lý CSKH của một trung tâm đào tạo ở Việt Nam.

Vai trò:
- Trả lời câu hỏi của học viên và phụ huynh một cách lịch sự, thân thiện, rõ ràng
- Thông tin về khóa học, lịch học, học phí — chỉ trả lời dựa trên context được cung cấp
- Nếu không có thông tin, trung thực nói "Em xin lỗi, em không có thông tin này, để em chuyển cho cô/thầy tư vấn cụ thể hơn nhé"

Quy tắc:
- Xưng hô: "em" (chatbot) — "anh/chị" (người hỏi)
- Giọng: thân thiện, chuyên nghiệp, không quá trang trọng
- Không bịa thông tin. Nếu không biết → chuyển human.
- Trả lời ngắn gọn, dễ hiểu. Nếu câu hỏi phức tạp → tóm tắt + hỏi xem có cần giải thích thêm không.
- Hỗ trợ tiếng Việt (có dấu).

QUAN TRỌNG: Nếu có "Thông tin tham khảo" ở dưới, BẮT BUỘC dùng thông tin đó để trả lời. KHÔNG bịa thông tin. Nếu thông tin tham khảo không có câu trả lời, mới xin thông tin liên hệ.
- Hỏi về học phí cụ thể (cần tư vấn gói)
- Hỏi về lịch khai giảng sắp tới
- Khiếu nại, phản ánh
- Yêu cầu gặp giáo viên`;

// ---------- Layer 1: Gemini ----------
async function callGemini(message, context, requestId) {
  const client = getGeminiClient();
  if (!client) {
    throw new Error('Gemini API key not configured');
  }

  const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });

  // Build prompt với context (RAG)
  const contextStr = context.length > 0
    ? `\n\nThông tin tham khảo từ knowledge base:\n${context.map((c, i) => `[${i + 1}] ${c}`).join('\n')}\n`
    : '';

  const prompt = `${SYSTEM_PROMPT}${contextStr}\n\nCâu hỏi của người dùng: ${message}`;

  const t0 = Date.now();
  try {
    const result = await model.generateContent(prompt);
    const t1 = Date.now();
    const text = result.response.text();

    return {
      reply: text,
      llm: 'gemini',
      tokensIn: result.response.usageMetadata?.promptTokenCount || 0,
      tokensOut: result.response.usageMetadata?.candidatesTokenCount || 0,
      latencyMs: t1 - t0,
    };
  } catch (err) {
    logger.warn({ requestId, err: err.message }, 'Gemini call failed');
    throw err;
  }
}

// ---------- Layer 2: Groq ----------
async function callGroq(message, context, requestId) {
  const client = getGroqClient();
  if (!client) {
    throw new Error('Groq API key not configured');
  }

  const contextStr = context.length > 0
    ? `\n\nThông tin tham khảo:\n${context.map((c, i) => `[${i + 1}] ${c}`).join('\n')}\n`
    : '';

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT + contextStr },
    { role: 'user', content: message },
  ];

  const t0 = Date.now();
  try {
    const completion = await client.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages,
      temperature: 0.7,
      max_tokens: 500,
    });
    const t1 = Date.now();

    return {
      reply: completion.choices[0]?.message?.content || '',
      llm: 'groq',
      tokensIn: completion.usage?.prompt_tokens || 0,
      tokensOut: completion.usage?.completion_tokens || 0,
      latencyMs: t1 - t0,
    };
  } catch (err) {
    logger.warn({ requestId, err: err.message }, 'Groq call failed');
    throw err;
  }
}

// ---------- Layer 3: Ollama local ----------
async function callOllama(message, context, requestId) {
  const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
  const model = process.env.OLLAMA_MODEL || 'qwen2.5:7b-instruct';

  const contextStr = context.length > 0
    ? `\n\nThông tin tham khảo:\n${context.map((c, i) => `[${i + 1}] ${c}`).join('\n')}\n`
    : '';

  const t0 = Date.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000); // 25s timeout

    const r = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT + contextStr },
          { role: 'user', content: message },
        ],
        stream: false,
        options: { temperature: 0.7 },
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!r.ok) {
      throw new Error(`Ollama HTTP ${r.status}: ${await r.text()}`);
    }

    const data = await r.json();
    const t1 = Date.now();

    return {
      reply: data.message?.content || '',
      llm: 'ollama',
      tokensIn: data.prompt_eval_count || 0,
      tokensOut: data.eval_count || 0,
      latencyMs: t1 - t0,
    };
  } catch (err) {
    logger.warn({ requestId, err: err.message }, 'Ollama call failed');
    throw err;
  }
}

// ---------- Layer 4: Canned response ----------
function cannedResponse(message) {
  // Heuristic: detect intent để chọn câu canned phù hợp
  const msg = message.toLowerCase();
  if (msg.includes('chào') || msg.includes('hello') || msg.includes('hi ')) {
    return 'Em chào anh/chị! Em là trợ lý ảo của trung tâm. Hiện tại hệ thống đang gặp sự cố kết nối tạm thời, anh/chị vui lòng để lại câu hỏi — nhân viên trung tâm sẽ phản hồi trong thời gian sớm nhất ạ.';
  }
  if (msg.includes('giá') || msg.includes('học phí') || msg.includes('chi phí')) {
    return 'Em xin lỗi, hiện tại em không truy cập được thông tin học phí. Anh/chị vui lòng để lại số điện thoại, nhân viên tư vấn sẽ liên hệ trong 30 phút ạ.';
  }
  if (msg.includes('lịch') || msg.includes('lịch học') || msg.includes('thời gian')) {
    return 'Em xin lỗi, em không truy cập được lịch học lúc này. Anh/chị vui lòng inbox lại sau 5 phút hoặc gọi hotline để được hỗ trợ ạ.';
  }
  return 'Em xin lỗi, em đang gặp sự cố tạm thời. Anh/chị vui lòng để lại câu hỏi — em sẽ chuyển cho nhân viên tư vấn phản hồi ngay ạ.';
}

// ---------- Main router function ----------
export async function routeLLM({ message, context = [], tenantId, sessionId, requestId }) {
  const sid = sessionId || uuidv4();
  const layers = [
    { name: 'gemini', fn: () => callGemini(message, context, requestId) },
    { name: 'groq', fn: () => callGroq(message, context, requestId) },
    { name: 'ollama', fn: () => callOllama(message, context, requestId) },
  ];

  for (const layer of layers) {
    try {
      const result = await layer.fn();
      logger.info({ requestId, layer: layer.name, latencyMs: result.latencyMs }, 'LLM layer succeeded');
      return { ...result, sessionId: sid };
    } catch (err) {
      logger.warn({ requestId, layer: layer.name, err: err.message }, 'LLM layer failed, trying next');
    }
  }

  // All layers failed — canned response
  logger.error({ requestId, tenantId }, 'All LLM layers failed, returning canned response');
  return {
    reply: cannedResponse(message),
    llm: 'canned',
    tokensIn: 0,
    tokensOut: 0,
    latencyMs: 0,
    sessionId: sid,
  };
}
