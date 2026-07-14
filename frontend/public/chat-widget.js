/**
 * AI Chatbot EDU — Embeddable Widget
 *
 * Cách nhúng vào website trung tâm:
 *   <script src="https://your-backend.onrender.com/widget/chat-widget.js"
 *           data-tenant="toan-euler"
 *           data-title="Trung tâm Toán Euler"
 *           async></script>
 */
(function() {
  const script = document.currentScript;
  const API_BASE = script.src.replace('/widget/chat-widget.js', '');
  const TENANT_ID = script.getAttribute('data-tenant') || 'dev-tenant';
  const TITLE = script.getAttribute('data-title') || 'Trợ lý ảo';
  let sessionId = null;
  let isOpen = false;

  // Inject CSS
  const css = `
    .chat-fab {
      position: fixed; bottom: 24px; right: 24px;
      width: 60px; height: 60px; background: #FF6B35;
      border-radius: 50%; cursor: pointer; z-index: 99999;
      box-shadow: 0 4px 16px rgba(255,107,53,0.4);
      display: flex; align-items: center; justify-content: center;
      transition: transform 0.2s;
    }
    .chat-fab:hover { transform: scale(1.05); }
    .chat-fab svg { width: 28px; height: 28px; fill: white; }
    .chat-panel {
      position: fixed; bottom: 96px; right: 24px;
      width: 360px; height: 500px; background: white;
      border-radius: 16px; z-index: 99999;
      box-shadow: 0 8px 32px rgba(0,0,0,0.15);
      display: none; flex-direction: column; overflow: hidden;
    }
    .chat-panel.open { display: flex; }
    .chat-panel-header {
      background: #1A1A1A; color: white; padding: 14px 18px;
      display: flex; align-items: center; gap: 10px;
    }
    .chat-panel-header .avatar {
      width: 32px; height: 32px; background: #FF6B35; border-radius: 50%;
      display: flex; align-items: center; justify-content: center; font-weight: 700;
    }
    .chat-panel-header .title { font-size: 14px; font-weight: 600; }
    .chat-panel-header .subtitle { font-size: 11px; color: #9ba1a4; }
    .chat-panel-messages {
      flex: 1; padding: 16px; overflow-y: auto; background: #f8f9fa;
      display: flex; flex-direction: column; gap: 10px;
    }
    .chat-panel-msg {
      max-width: 80%; padding: 8px 12px; border-radius: 14px; font-size: 13px; line-height: 1.5;
    }
    .chat-panel-msg.user { align-self: flex-end; background: #FF6B35; color: white; }
    .chat-panel-msg.bot { align-self: flex-start; background: white; border: 1px solid #e5e7eb; }
    .chat-panel-input {
      padding: 10px; display: flex; gap: 6px; border-top: 1px solid #e5e7eb;
    }
    .chat-panel-input input {
      flex: 1; padding: 8px 12px; border: 1px solid #e5e7eb; border-radius: 16px; font-size: 13px; outline: none;
    }
    .chat-panel-input button {
      padding: 8px 14px; background: #FF6B35; color: white; border: none; border-radius: 16px; cursor: pointer; font-weight: 600;
    }
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  // FAB button
  const fab = document.createElement('div');
  fab.className = 'chat-fab';
  fab.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>';
  document.body.appendChild(fab);

  // Chat panel
  const panel = document.createElement('div');
  panel.className = 'chat-panel';
  panel.innerHTML = `
    <div class="chat-panel-header">
      <div class="avatar">E</div>
      <div>
        <div class="title">${TITLE}</div>
        <div class="subtitle">Trực tuyến · Trả lời tức thì</div>
      </div>
    </div>
    <div class="chat-panel-messages" id="cp-messages">
      <div class="chat-panel-msg bot">Em chào anh/chị! Em có thể giúp gì cho anh/chị ạ?</div>
    </div>
    <div class="chat-panel-input">
      <input type="text" id="cp-input" placeholder="Nhập câu hỏi..." />
      <button id="cp-send">Gửi</button>
    </div>
  `;
  document.body.appendChild(panel);

  fab.addEventListener('click', () => {
    isOpen = !isOpen;
    panel.classList.toggle('open', isOpen);
  });

  async function send() {
    const input = document.getElementById('cp-input');
    const text = input.value.trim();
    if (!text) return;
    addMsg(text, true);
    input.value = '';
    const typing = addMsg('Đang gõ...', false, true);
    try {
      const r = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-tenant-id': TENANT_ID },
        body: JSON.stringify({ message: text, session_id: sessionId }),
      });
      const data = await r.json();
      typing.remove();
      if (data.reply) {
        addMsg(data.reply, false);
        sessionId = data.session_id;
      }
    } catch (err) {
      typing.remove();
      addMsg('Lỗi kết nối. Vui lòng thử lại sau.', false);
    }
  }

  function addMsg(text, isUser, isTyping) {
    const div = document.createElement('div');
    div.className = `chat-panel-msg ${isUser ? 'user' : 'bot'}`;
    div.textContent = text;
    if (isTyping) div.style.color = '#9ba1a4';
    document.getElementById('cp-messages').appendChild(div);
    document.getElementById('cp-messages').scrollTop = 999999;
    return div;
  }

  document.getElementById('cp-send').addEventListener('click', send);
  document.getElementById('cp-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') send();
  });
})();
