import React from 'react';
import ReactDOM from 'react-dom/client';
import { ChatWidget } from './components/ChatWidget';
import { InsightCard } from './components/InsightCard';
import { SubscriptionCard } from './components/SubscriptionCard';
import { backendService } from './services/backendService';
import { Insight, SubscriptionConfig } from './types';

interface LogisticsAIConfig {
    apiUrl: string;
}

const injectTailwind = () => {
    if (!document.querySelector('script[src*="tailwindcss.com"]')) {
        const script = document.createElement('script');
        script.src = "https://cdn.tailwindcss.com";
        document.head.appendChild(script);
    }
    // Also inject the custom styles from index.html
    const styleId = 'logistics-ai-styles';
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
          ::-webkit-scrollbar { width: 4px; height: 4px; }
          ::-webkit-scrollbar-track { background: transparent; }
          ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
          .animate-fade-in { animation: fadeIn 0.3s ease-in-out; }
          @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        `;
        document.head.appendChild(style);
    }
};

const LogisticsAI = {
    init: (config: LogisticsAIConfig) => {
        injectTailwind();
        if (config.apiUrl) {
            backendService.setBaseUrl(config.apiUrl);
        }
    },

    renderChat: (containerId: string, options: { startMessage?: string } = {}) => {
        // Ensure styles are present even if init wasn't called (though init is recommended)
        injectTailwind();

        const container = document.getElementById(containerId);
        if (!container) {
            console.error(`Container #${containerId} not found.`);
            return;
        }

        const root = ReactDOM.createRoot(container);

        const EmbeddedChatWrapper = () => {
             const [isOpen, setIsOpen] = React.useState(false);

             return (
                 <>
                    {/* Floating Button */}
                    <button
                        type="button"
                        onClick={() => setIsOpen(true)}
                        style={{
                            position: 'fixed',
                            bottom: '24px',
                            right: '24px',
                            width: '56px',
                            height: '56px',
                            borderRadius: '50%',
                            backgroundColor: '#2563eb', // blue-600
                            color: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                            cursor: 'pointer',
                            zIndex: 9999,
                            border: 'none'
                        }}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    </button>

                    {isOpen && (
                        <div style={{ position: 'relative', zIndex: 10000 }}>
                            <ChatWidget
                                onClose={() => setIsOpen(false)}
                                startMessage={options.startMessage}
                            />
                        </div>
                    )}
                 </>
             );
        };

        root.render(<EmbeddedChatWrapper />);
    },

    renderInsightCard: (containerId: string, insight: Insight) => {
        injectTailwind();
        const container = document.getElementById(containerId);
        if (!container) return;
        const root = ReactDOM.createRoot(container);
        root.render(
            <div className="logistics-ai-widget">
                <InsightCard insight={insight} onAskDetails={() => {}} onFeedback={() => {}} />
            </div>
        );
    },

    renderSubscriptionList: (containerId: string, subscriptions: SubscriptionConfig[]) => {
        injectTailwind();
        const container = document.getElementById(containerId);
        if (!container) return;
        const root = ReactDOM.createRoot(container);
        root.render(
            <div className="logistics-ai-widget space-y-3">
                 {subscriptions.map(sub => (
                     <SubscriptionCard key={sub.id} subscription={sub} />
                 ))}
            </div>
        );
    }
};

// Expose to window
(window as any).LogisticsAI = LogisticsAI;

export default LogisticsAI;
