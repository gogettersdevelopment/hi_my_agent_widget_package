import { marked } from 'marked';
import { io, Socket } from 'socket.io-client';

export class AgentChatWidget extends HTMLElement {
    private socket: Socket | null = null;

    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    connectedCallback() {
        this.render();
        this.initSocket();
    }

    getPersistentUserId(): string {
        if (typeof window === 'undefined') return '';
        let userId = localStorage.getItem('agent_chat_user_id');
        if (!userId) {
            const siteName = window.location.hostname;
            const randomArray = new Uint8Array(4);
            window.crypto.getRandomValues(randomArray);
            const randomHex = Array.from(randomArray).map(b => b.toString(16).padStart(2, '0')).join('');
            userId = `${siteName}-${randomHex}`;
            localStorage.setItem('agent_chat_user_id', userId);
        }
        return userId;
    }

    private initSocket() {
        const apiUrl = this.getAttribute('api-url');
        const uid = this.getPersistentUserId();

        if (!apiUrl || this.socket) return;

        // NestJS namespace usually matches the gateway path, e.g., /chat
        this.socket = io(`${apiUrl}/chat`, {
            query: { platformUserId: uid },
            transports: ['websocket']
        });

        this.socket.on('connect', () => {
            console.log('[AgentChat] Socket Connected');
        });

        this.socket.on('staff_reply', (data: { content: string }) => {
            const msgBox = this.shadowRoot!.getElementById('messages') as HTMLElement;
            if (msgBox && data.content) {
                const htmlContent = marked.parse(data.content) as string;
                this.appendMsg(msgBox, htmlContent, 'agent');

                // Visual notification if closed
                const win = this.shadowRoot!.getElementById('win');
                if (win && !win.classList.contains('open')) {
                    const btn = this.shadowRoot!.getElementById('btn');
                    if (btn) btn.style.border = '2px solid #ef4444';
                }
            }
        });
    }

    render() {
        const color = this.getAttribute('primary-color') || '#2563eb';
        const title = this.getAttribute('title') || 'AI Assistant';
        const welcome = this.getAttribute('welcome-message') || 'Hello!';
        const iconAttr = this.getAttribute('icon') || '💬';

        const isUrl = iconAttr.startsWith('http') || iconAttr.startsWith('./') || iconAttr.startsWith('/');
        const iconHtml = isUrl ? `<img src="${iconAttr}" style="width:100%;height:100%;object-fit:cover" />` : `<span>${iconAttr}</span>`;

        this.shadowRoot!.innerHTML = `
            <style>
                :host { --primary: ${color}; }
                .floating-container { position: fixed; bottom: 20px; right: 20px; z-index: 2147483647; font-family: -apple-system, sans-serif; }
                #messages { display: flex; flex-direction: column; gap: 12px; height: 450px; overflow-y: auto; padding: 15px; background: #f9fafb; text-align: left; scroll-behavior: smooth; }
                .msg { padding: 12px 16px; border-radius: 12px; width: fit-content; max-width: 85%; font-size: 14px; line-height: 1.5; word-wrap: break-word; }
                .agent { align-self: flex-start; background: white; border: 1px solid #e5e7eb; border-bottom-left-radius: 2px; }
                .user { align-self: flex-end; background: var(--primary); color: white; border-bottom-right-radius: 2px; }
                .chat-window { width: 380px; height: 600px; background: white; border-radius: 16px; box-shadow: 0 10px 40px rgba(0,0,0,0.1); display: none; flex-direction: column; overflow: hidden; border: 1px solid #e5e7eb; position: absolute; bottom: 80px; right: 0; }
                .chat-window.open { display: flex; }
                .header { background: var(--primary); color: white; padding: 18px; display: flex; justify-content: space-between; font-weight: 600; }
                .input-area { padding: 15px; border-top: 1px solid #e5e7eb; display: flex; gap: 8px; }
                input { flex: 1; padding: 12px; border: 1px solid #d1d5db; border-radius: 8px; outline: none; }
                .chat-btn { width: 60px; height: 60px; border-radius: 50%; background: var(--primary); border: none; color: white; font-size: 26px; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 15px rgba(0,0,0,0.15); overflow: hidden; padding: 0; }
                .typing { display: flex; gap: 4px; padding: 5px; }
                .dot { width: 6px; height: 6px; background: #94a3b8; border-radius: 50%; animation: bounce 1.4s infinite ease-in-out both; }
                .dot:nth-child(1) { animation-delay: -0.32s; } .dot:nth-child(2) { animation-delay: -0.16s; }
                @keyframes bounce { 0%, 80%, 100% { transform: scale(0); } 40% { transform: scale(1); } }
            </style>
            <div class="floating-container">
                <div class="chat-window" id="win">
                    <div class="header"><span>${title}</span><button id="close" style="background:none;border:none;color:white;cursor:pointer;font-size:18px">✕</button></div>
                    <div id="messages"></div>
                    <div class="input-area"><input type="text" id="in" placeholder="Type a message..."></div>
                </div>
                <button class="chat-btn" id="btn">${iconHtml}</button>
            </div>
        `;
        this.setupEvents(welcome);
    }

    setupEvents(welcome: string) {
        const btn = this.shadowRoot!.getElementById('btn');
        const win = this.shadowRoot!.getElementById('win');
        const input = this.shadowRoot!.getElementById('in') as HTMLInputElement;
        const msgBox = this.shadowRoot!.getElementById('messages') as HTMLElement;

        if (welcome) this.appendMsg(msgBox, welcome, 'agent');

        btn!.onclick = () => {
            win!.classList.toggle('open');
            btn!.style.border = 'none'; // Clear notification
            setTimeout(() => msgBox.scrollTop = msgBox.scrollHeight, 10);
        };

        this.shadowRoot!.getElementById('close')!.onclick = () => win!.classList.remove('open');

        input.onkeypress = async (e) => {
            if (e.key === 'Enter' && input.value.trim()) {
                const val = input.value;
                input.value = '';
                this.appendMsg(msgBox, val, 'user');
                await this.streamResponse(val, msgBox);
            }
        };
    }

    appendMsg(box: HTMLElement, txt: string, role: string) {
        const el = document.createElement('div');
        el.className = `msg ${role}`;
        el.innerHTML = txt;
        box.appendChild(el);
        box.scrollTop = box.scrollHeight;
        return el;
    }

    async streamResponse(msg: string, box: HTMLElement) {
        const apiUrl = this.getAttribute('api-url');
        const token = this.getAttribute('public-token');
        const uid = this.getPersistentUserId();

        const agentEl = this.appendMsg(box, '<div class="typing"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>', 'agent');
        let fullText = '';
        let started = false;

        try {
            const response = await fetch(`${apiUrl}/v1/agent-chats/chat-widget`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-agent-token': token || '' },
                body: JSON.stringify({ message: msg, userId: uid })
            });

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            if (!reader) throw new Error("No reader");

            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                const chunk = decoder.decode(value);
                const lines = chunk.split('\n');

                for (const line of lines) {
                    if (line.startsWith('data:')) {
                        const dataStr = line.replace('data:', '').trim();
                        if (dataStr === '[DONE]') break;
                        try {
                            const parsed = JSON.parse(dataStr);
                            const content = parsed.message || parsed.data || "";
                            if (content && !started) {
                                started = true;
                                agentEl.innerHTML = '';
                            }
                            fullText += content;
                        } catch {
                            if (!started) { started = true; agentEl.innerHTML = ''; }
                            fullText += dataStr;
                        }
                    }
                }
                if (started) {
                    agentEl.innerHTML = marked.parse(fullText.replace(/\\n/g, '\n')) as string;
                }
                box.scrollTop = box.scrollHeight;
            }
        } catch (e) { agentEl.innerHTML = "Error connecting."; }
    }

    disconnectedCallback() {
        if (this.socket) {
            this.socket.disconnect();
        }
    }
}