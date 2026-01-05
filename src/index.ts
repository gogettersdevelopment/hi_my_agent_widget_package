import React, { useEffect, useState } from 'react';
import { AgentChatWidget as CoreWidget } from './core';
import { HiMyAgentAttributes } from './types';

export const AgentChatWidget: React.FC<HiMyAgentAttributes> = (props) => {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
        // Only run this in the browser
        if (typeof window !== 'undefined' && !customElements.get('agent-chat-widget')) {
            customElements.define('agent-chat-widget', CoreWidget);
        }
    }, []);

    // Return null during Server Side Rendering to prevent "HTMLElement is not defined"
    if (!isMounted) return null;

    return React.createElement('agent-chat-widget', {
        'api-url': props['api-url'],
        'public-token': props['public-token'],
        'title': props.title,
        'primary-color': props['primary-color'],
        'icon': props.icon,
        'welcome-message': props['welcome-message'],
    });
};