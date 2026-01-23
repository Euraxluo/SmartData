import React, { useEffect, useState } from 'react';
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

// Wrapper Component to fetch Insight
const InsightCardWrapper: React.FC<{ insightId?: string }> = ({ insightId }) => {
    const [insight, setInsight] = useState<Insight | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchInsight = async () => {
            // If insightId is 'latest' or undefined, we might want a specific endpoint
            // For now, let's just get all and pick the first one as 'latest' simulation
            // In a real scenario: backendService.getInsight(insightId)
            try {
                const insights = await backendService.getInsights();
                if (insights && insights.length > 0) {
                     // If ID is provided, try to find it, otherwise take first
                    const found = insightId && insightId !== 'latest'
                        ? insights.find(i => i.id === insightId)
                        : insights[0];
                    setInsight(found || insights[0]);
                }
            } catch (e) {
                console.error("Failed to fetch insight", e);
            } finally {
                setLoading(false);
            }
        };
        fetchInsight();
    }, [insightId]);

    if (loading) return <div className="p-4 text-slate-400 text-sm">Loading insight...</div>;
    if (!insight) return <div className="p-4 text-slate-400 text-sm">No insight available</div>;

    return <InsightCard insight={insight} onAskDetails={() => {}} onFeedback={() => {}} />;
};

// Wrapper Component to fetch Subscriptions
const SubscriptionListWrapper: React.FC = () => {
    const [subscriptions, setSubscriptions] = useState<SubscriptionConfig[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchSubs = async () => {
            try {
                const subs = await backendService.getSubscriptions();
                setSubscriptions(subs);
            } catch (e) {
                console.error("Failed to fetch subscriptions", e);
            } finally {
                setLoading(false);
            }
        };
        fetchSubs();
    }, []);

    if (loading) return <div className="p-4 text-slate-400 text-sm">Loading subscriptions...</div>;

    return (
        <div className="logistics-ai-widget space-y-3">
             {subscriptions.length === 0 ? (
                 <div className="text-slate-400 text-sm">No subscriptions found</div>
             ) : (
                 subscriptions.map(sub => (
                     <SubscriptionCard key={sub.id} subscription={sub} />
                 ))
             )}
        </div>
    );
};

const LogisticsAI = {
    init: (config: LogisticsAIConfig) => {
        injectTailwind();
        if (config.apiUrl) {
            backendService.setBaseUrl(config.apiUrl);
        }
    },

    renderChat: (containerId: string, options: { startMessage?: string } = {}) => {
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

    // Updated signature: pass insightId or 'latest' instead of object
    renderInsightCard: (containerId: string, insightId: string = 'latest') => {
        injectTailwind();
        const container = document.getElementById(containerId);
        if (!container) return;
        const root = ReactDOM.createRoot(container);
        root.render(
            <div className="logistics-ai-widget">
                <InsightCardWrapper insightId={insightId} />
            </div>
        );
    },

    // Updated signature: no object passed, fetches from backend
    renderSubscriptionList: (containerId: string) => {
        injectTailwind();
        const container = document.getElementById(containerId);
        if (!container) return;
        const root = ReactDOM.createRoot(container);
        root.render(<SubscriptionListWrapper />);
    }
};

// Expose to window
(window as any).LogisticsAI = LogisticsAI;

export default LogisticsAI;
