/**
 * AI Chatbot EDU - Embeddable Widget for MathX
 *
 * Usage:
 *   <script src="https://YOUR-BACKEND.onrender.com/widget/chat-widget.js"
 *           data-tenant="mathx"
 *           data-title="MathX - Thích Học Toán"
 *           async></script>
 */
(function() {
  const script = document.currentScript;
  const API_BASE = script.src.replace('/widget/chat-widget.js', '');
  const TENANT_ID = script.getAttribute('data-tenant') || 'mathx';
  const TITLE = script.getAttribute('data-title') || 'MathX';
  let sessionId = null;
  let isOpen = false;
  let leadFormShown = false;

  const LEAD_KEYWORDS = ['đăng ký', 'tu vấn', 'tư vấn', 'lien he', 'điện thoại', 'muốn học', 'đăng kí'];

  // CSS
  const css = `
    .chat-fab {
      position: fixed; bottom: 24px; right: 24px;
      width: 60px; height: 60px;
      background: linear-gradient(135deg, #FF6B35 0%, #FF8C42 100%);
      border-radius: 50%; cursor: pointer; z-index: 99999;
      box-shadow: 0 4px 16px rgba(255,107,53,0.4);
      display: flex; align-items: center; justify-content: center;
      transition: transform 0.2s;
    }
    .chat-fab:hover { transform: scale(1.05); }
    .chat-fab svg { width: 28px; height: 28px; fill: white; }
    .chat-panel {
      position: fixed; bottom: 96px; right: 24px;
      width: 360px; height: 540px; background: white;
      border-radius: 16px; z-index: 99999;
      box-shadow: 0 8px 32px rgba(0,0,0,0.15);
      display: none; flex-direction: column; overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .chat-panel.open { display: flex; }
    .chat-panel-header {
      background: linear-gradient(135deg, #1A1A1A 0%, #2d2d2d 100%);
      color: white; padding: 14px 18px;
      display: flex; align-items: center; gap: 10px;
    }
    .chat-panel-header .avatar {
      width: 36px; height: 36px;
      background: linear-gradient(135deg, #FF6B35 0%, #FF8C42 100%);
      border-radius: 50%; display: flex; align-items: center; justify-content: center;
      font-weight: 800; color: white; font-size: 14px;
    }
    .chat-panel-header .title { font-size: 15px; font-weight: 700; }
    .chat-panel-header .subtitle { font-size: 11px; color: #9ca3af; }
    .chat-panel-messages {
      flex: 1; padding: 16px; overflow-y: auto; background: #f8fafc;
      display: flex; flex-direction: column; gap: 10px;
    }
    .chat-panel-msg {
      max-width: 80%; padding: 10px 14px; border-radius: 16px; font-size: 13.5px; line-height: 1.5;
    }
    .chat-panel-msg.user { align-self: flex-end; background: linear-gradient(135deg, #FF6B35 0%, #FF8C42 100%); color: white; }
    .chat-panel-msg.bot { align-self: flex-start; background: white; border: 1px solid #e5e7eb; color: #1A1A1A; }
    .chat-panel-msg.typing { color: #9ca3af; font-style: italic; }
    .chat-panel-msg.lead-form {
      align-self: flex-start; background: #fef3e8; border: 2px solid #FF6B35; padding: 14px;
    }
    .chat-suggestions {
      padding: 8px 12px; background: white; border-top: 1px solid #f3f4f5;
      display: flex; gap: 6px; flex-wrap: wrap;
    }
    .chat-suggestions button {
      padding: 5px 12px; background: #f8fafc; border: 1px solid #e5e7eb;
      border-radius: 12px; font-size: 12px; cursor: pointer; color: #4b5563;
      transition: all 0.15s;
    }
    .chat-suggestions button:hover { background: #fef3e8; border-color: #FF6B35; color: #FF6B35; }
    .chat-panel-input {
      padding: 12px; display: flex; gap: 8px; border-top: 1px solid #e5e7eb;
    }
    .chat-panel-input input {
      flex: 1; padding: 10px 14px; border: 1px solid #e5e7eb; border-radius: 20px; font-size: 14px; outline: none;
    }
    .chat-panel-input input:focus { border-color: #FF6B35; }
    .chat-panel-input button {
      padding: 10px 20px; background: linear-gradient(135deg, #FF6B35 0%, #FF8C42 100%);
      color: white; border: none; border-radius: 20px; cursor: pointer; font-weight: 600; font-size: 14px;
    }
    .lead-form-content { display: flex; flex-direction: column; gap: 8px; }
    .lead-form-content input {
      padding: 8px 10px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 13px; outline: none;
    }
    .lead-form-content button {
      background: #FF6B35; color: white; border: none; padding: 8px 14px;
      border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 13px;
    }
    .lead-form-content button:hover { background: #e55a2b; }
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
      <div class="avatar">M</div>
      <div>
        <div class="title">${TITLE}</div>
        <div class="subtitle">Trực tuyến · Trả lời tức thì</div>
      </div>
    </div>
    <div class="chat-panel-messages" id="cp-messages">
      <div class="chat-panel-msg bot">Em chào anh/chị! Em là trợ lý ảo của ${TITLE}. Em có thể giúp gì cho anh/chị ạ?</div>
    </div>
    <div class="chat-suggestions">
      <button data-msg="Học phí MathX bao nhiêu?">Học phí</button>
      <button data-msg="Lịch học tối thế nào?">Lịch tối</button>
      <button data-msg="Sĩ số 1 lớp?">Sĩ số</button>
      <button data-msg="Có nhóm Zalo không?">Nhóm Zalo</button>
      <button data-msg="Em muốn đăng ký học">Đăng ký</button>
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

  // Suggestion buttons
  document.querySelectorAll('.chat-suggestions button').forEach(btn => {
    btn.addEventListener('click', () => {
      const msg = btn.getAttribute('data-msg');
      document.getElementById('cp-input').value = msg;
      send();
    });
  });

  function addMsg(text, isUser, isTyping, isLeadForm) {
    const div = document.createElement('div');
    div.className = 'chat-panel-msg ' + (isUser ? 'user' : (isLeadForm ? 'lead-form' : (isTyping ? 'typing' : 'bot')));
    if (isLeadForm) {
      div.innerHTML = text;
    } else {
      div.textContent = text;
    }
    document.getElementById('cp-messages').appendChild(div);
    document.getElementById('cp-messages').scrollTop = 999999;
    return div;
  }

  function showLeadForm() {
    if (leadFormShown) return;
    leadFormShown = true;
    const formHtml = `
      <div class="lead-form-content">
        <strong>Để lại thông tin để được tư vấn miễn phí</strong>
        <input type="text" id="leadName" placeholder="Tên phụ huynh/học sinh" />
        <input type="tel" id="leadPhone" placeholder="Số điện thoại" />
        <input type="text" id="leadClass" placeholder="Lớp (vd: Lớp 5)" />
        <button id="leadSubmit">Gửi yêu cầu tư vấn</button>
      </div>
    `;
    addMsg(formHtml, false, false, true);
    document.getElementById('leadSubmit').addEventListener('click', submitLead);
  }

  async function submitLead() {
    const name = document.getElementById('leadName').value.trim();
    const phone = document.getElementById('leadPhone').value.trim();
    const student_class = document.getElementById('leadClass').value.trim();
    if (!name || !phone) {
      alert('Vui lòng nhập tên và số điện thoại');
      return;
    }
    try {
      const r = await fetch(API_BASE + '/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-tenant-id': TENANT_ID },
        body: JSON.stringify({ name, phone, student_class, session_id: sessionId }),
      });
      const data = await r.json();
      addMsg(data.message || 'Cảm ơn anh/chị! Nhân viên sẽ liên hệ trong 30 phút.', false);
      document.querySelectorAll('.chat-panel-msg.lead-form').forEach(f => f.remove());
      leadFormShown = false;
    } catch (err) {
      addMsg('Lỗi kết nối. Vui lòng thử lại.', false);
    }
  }

  async function send() {
    const input = document.getElementById('cp-input');
    const text = input.value.trim();
    if (!text) return;
    addMsg(text, true);
    input.value = '';
    const typing = addMsg('Đang trả lời...', false, true);
    try {
      const r = await fetch(API_BASE + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-tenant-id': TENANT_ID },
        body: JSON.stringify({ message: text, session_id: sessionId }),
      });
      const data = await r.json();
      typing.remove();
      if (data.reply) {
        addMsg(data.reply, false);
        sessionId = data.session_id;
        const lowerText = text.toLowerCase();
        if (LEAD_KEYWORDS.some(k => lowerText.includes(k))) {
          setTimeout(() => showLeadForm(), 500);
        }
      }
    } catch (err) {
      typing.remove();
      addMsg('Lỗi kết nối tới server. Vui lòng thử lại sau.', false);
    }
  }

  document.getElementById('cp-send').addEventListener('click', send);
  document.getElementById('cp-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') send();
  });
})();
