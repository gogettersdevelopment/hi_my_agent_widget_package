import { AgentChatWidget } from './core';
export * from './types';

export function registerHiMyAgent() {
    if (typeof window !== 'undefined' && !customElements.get('agent-chat-widget')) {
        customElements.define('agent-chat-widget', AgentChatWidget);
    }
}