import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';
import { logger } from '../utils/logger.js';
import { v4 as uuidv4 } from 'uuid';

let geminiClient = null;
let groqClient = null;

function getGemini() {
  if (!geminiClient && process.env.GEMINI_API_KEY) {
    geminiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return geminiClient;
}
function getGroq() {
  if (!groqClient && process.env.GROQ_API_KEY) {
    groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groqClient;
}

const SYSTEM_PROMPT = `Bạn là trợ lý CSKH của một trung tâm đào tạo ở Việt Nam.

Vai trò:
- Trả lời câu hỏi của học viên và phụ huynh một cách lịch sự, thân thiện, rõ ràng
- Thông tin về khóa học, lịch học, học phí — chỉ trả lời dựa trên context được cung cấp
- Nếu không có thông tin, trung thực nói "Em xin lỗi, em không có thông tin này, để em chuyển cho cô/thầy tư vấn cụ thể hơn nhé"

Quy tắc:
- Xưng hô: "em" (chatbot) — "anh/chị" (người hỏi)
- Giọng: thân thiện, chuyên nghiệp, không quá trang trọng
- Không bịa thông tin. Nếu không biết → chuyển human.
- Trả lời ngắn gọn, dễ hiểu, tiếng Việt có dấu.

Nếu câu hỏi thuộc các loại sau, hãy xin thông tin liên hệ để chuyển cho nhân viên tư vấn:
- Hỏi về học phí cụ thể (cần tư vấn gói)
- Hỏi về lịch khai giảng sắp tới
- Khiếu nại, phản ánh
- Yêu cầu gặp giáo viên`;

async function callGemini(message, context, requestId) {
  const client = getGemini();
  if (!client) throw new Error('Gemini API key not configured');
  const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });
  const ctxStr = context.length > 0
    ? `\n\nThông tin tham khảo từ knowledge base:\n${context.map((c, i) => `[${i + 1}] ${c}`).join('\n')}\n`
    : '';
  const prompt = `${SYSTEM_PROMPT}${ctxStr}\n\nCâu hỏi của người dùng: ${message}`;
  const t0 = Date.now();
  try {
    const result = await model.generateContent(prompt);
    return {
      reply: result.response.text(),
      llm: 'gemini',
      tokensIn: result.response.usageMetadata?.promptTokenCount || 0,
      tokensOut: result.response.usageMetadata?.candidatesTokenCount || 0,
      latencyMs: Date.now() - t0,
    };
  } catch (err) {
    logger.warn({ requestId, err: err.message }, 'Gemini failed');
    throw err;
  }
}

async function callGroq(message, context, requestId) {
  const client = getGroq();
  if (!client) throw new Error('Groq API key not configured');
  const ctxStr = context.length > 0
    ? `\n\nThông tin tham khảo:\n${context.map((c, i) => `[${i + 1}] ${c}`).join('\n')}\n`
    : '';
  const t0 = Date.now();
  try {
    const completion = await client.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT + ctxStr },
        { role: 'user', content: message },
      ],
      temperature: 0.7,
      max_tokens: 500,
    });
    return {
      reply: completion.choices[0]?.message?.content || '',
      llm: 'groq',
      tokensIn: completion.usage?.prompt_tokens || 0,
      tokensOut: completion.usage?.completion_tokens || 0,
      latencyMs: Date.now() - t0,
    };
  } catch (err) {
    logger.warn({ requestId, err: err.message }, 'Groq failed');
    throw err;
  }
}

async function callOllama(message, context, requestId) {
  const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
  const model = process.env.OLLAMA_MODEL || 'qwen3.5:4b';
  const ctxStr = context.length > 0
    ? `\n\nThông tin tham khảo:\n${context.map((c, i) => `[${i + 1}] ${c}`).join('\n')}\n`
    : '';
  const t0 = Date.now();
  try {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), 25000);
    const r = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT + ctxStr },
          { role: 'user', content: message },
        ],
        stream: false,
        options: { temperature: 0.7 },
      }),
      signal: c.signal,
    });
    clearTimeout(t);
    if (!r.ok) throw new Error(`Ollama HTTP ${r.status}`);
    const data = await r.json();
    return {
      reply: data.message?.content || '',
      llm: 'ollama',
      tokensIn: data.prompt_eval_count || 0,
      tokensOut: data.eval_count || 0,
      latencyMs: Date.now() - t0,
    };
  } catch (err) {
    logger.warn({ requestId, err: err.message }, 'Ollama failed');
    throw err;
  }
}

function cannedResponse(message) {
  const msg = message.toLowerCase();
  if (msg.includes('chào') || msg.includes('hello') || msg.includes('hi ')) {
    return 'Em chào anh/chị! Em là trợ lý ảo của trung tâm. Hiện tại hệ thống đang gặp sự cố kết nối tạm thời, anh/chị vui lòng để lại câu hỏi — nhân viên trung tâm sẽ phản hồi trong thời gian sớm nhất ạ.';
  }
  if (msg.includes('giá') || msg.includes('học phí') || msg.includes('chi phí')) {
    return 'Em xin lỗi, hiện tại em không truy cập được thông tin học phí. Anh/chị vui lòng để lại số điện thoại, nhân viên tư vấn sẽ liên hệ trong 30 phút ạ.';
  }
  if (msg.includes('lịch') || msg.includes('lịch học')) {
    return 'Em xin lỗi, em không truy cập được lịch học lúc này. Anh/chị vui lòng inbox lại sau 5 phút hoặc gọi hotline để được hỗ trợ ạ.';
  }
  return 'Em xin lỗi, em đang gặp sự cố tạm thời. Anh/chị vui lòng để lại câu hỏi — em sẽ chuyển cho nhân viên tư vấn phản hồi ngay ạ.';
}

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
      logger.info({ requestId, layer: layer.name, ms: result.latencyMs }, 'LLM succeeded');
      return { ...result, sessionId: sid };
    } catch (err) {
      logger.warn({ requestId, layer: layer.name }, 'Layer failed, trying next');
    }
  }
  logger.error({ requestId }, 'All LLM layers failed → canned');
  return {
    reply: cannedResponse(message),
    llm: 'canned',
    tokensIn: 0,
    tokensOut: 0,
    latencyMs: 0,
    sessionId: sid,
  };
}
