export interface HiMyAgentAttributes {
    'api-url': string;
    'public-token': string;
    'title'?: string;
    'primary-color'?: string;
    'icon'?: string;
    'welcome-message'?: string;
}

declare global {
    namespace JSX {
        interface IntrinsicElements {
            'agent-chat-widget': any;
        }
    }
}