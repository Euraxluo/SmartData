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

const injectStyles = () => {
    // Inject Tailwind CDN (Async)
    if (!document.querySelector('script[src*="tailwindcss.com"]')) {
        const script = document.createElement('script');
        script.src = "https://cdn.tailwindcss.com";
        document.head.appendChild(script);
    }

    // Inject Custom Scoped Styles (Critical CSS)
    // This ensures the widget looks good immediately (FOUC prevention) and provides a fallback.
    const styleId = 'logistics-ai-styles';
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
          /* Widget Scoped Reset & Base Styles */
          .logistics-ai-widget {
              font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif;
              color: #334155; /* slate-700 */
              line-height: 1.5;
              font-size: 14px;
          }
          .logistics-ai-widget * {
              box-sizing: border-box;
          }

          /* Polyfill/Shim for Common Tailwind Classes used in Components */
          /* These apply if Tailwind hasn't loaded yet or is overridden */
          .logistics-ai-widget .bg-white { background-color: white; }
          .logistics-ai-widget .bg-slate-50 { background-color: #f8fafc; }
          .logistics-ai-widget .rounded-xl { border-radius: 0.75rem; }
          .logistics-ai-widget .rounded-lg { border-radius: 0.5rem; }
          .logistics-ai-widget .border { border-width: 1px; border-style: solid; border-color: #e2e8f0; }
          .logistics-ai-widget .shadow-sm { box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05); }
          .logistics-ai-widget .p-4 { padding: 1rem; }
          .logistics-ai-widget .p-3 { padding: 0.75rem; }
          .logistics-ai-widget .mb-4 { margin-bottom: 1rem; }
          .logistics-ai-widget .flex { display: flex; }
          .logistics-ai-widget .items-center { align-items: center; }
          .logistics-ai-widget .justify-between { justify-content: space-between; }
          .logistics-ai-widget .gap-3 { gap: 0.75rem; }
          .logistics-ai-widget .gap-2 { gap: 0.5rem; }
          .logistics-ai-widget .font-semibold { font-weight: 600; }
          .logistics-ai-widget .text-sm { font-size: 0.875rem; line-height: 1.25rem; }
          .logistics-ai-widget .text-xs { font-size: 0.75rem; line-height: 1rem; }
          .logistics-ai-widget .text-slate-500 { color: #64748b; }
          .logistics-ai-widget .text-slate-700 { color: #334155; }

          /* Level Specifics (Fallbacks) */
          .logistics-ai-widget .bg-orange-50 { background-color: #fff7ed; }
          .logistics-ai-widget .text-orange-700 { color: #c2410c; }
          .logistics-ai-widget .text-orange-500 { color: #f97316; }
          .logistics-ai-widget .border-orange-200 { border-color: #fed7aa; }

          .logistics-ai-widget .bg-green-50 { background-color: #f0fdf4; }
          .logistics-ai-widget .text-green-700 { color: #15803d; }
          .logistics-ai-widget .text-green-500 { color: #22c55e; }
          .logistics-ai-widget .border-green-200 { border-color: #bbf7d0; }

          .logistics-ai-widget .bg-blue-50 { background-color: #eff6ff; }
          .logistics-ai-widget .text-blue-700 { color: #1d4ed8; }
          .logistics-ai-widget .text-blue-500 { color: #3b82f6; }
          .logistics-ai-widget .border-blue-200 { border-color: #bfdbfe; }

          /* Scrollbar & Animation */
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
            try {
                const insights = await backendService.getInsights();
                if (insights && insights.length > 0) {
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

    if (loading) return <div className="p-4 text-slate-400 text-sm font-sans">Loading insight...</div>;
    if (!insight) return <div className="p-4 text-slate-400 text-sm font-sans">No insight available</div>;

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

    if (loading) return <div className="p-4 text-slate-400 text-sm font-sans">Loading subscriptions...</div>;

    return (
        <div className="logistics-ai-widget space-y-3">
             {subscriptions.length === 0 ? (
                 <div className="text-slate-400 text-sm font-sans">No subscriptions found</div>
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
        injectStyles();
        if (config.apiUrl) {
            backendService.setBaseUrl(config.apiUrl);
        }
    },

    renderChat: (containerId: string, options: { startMessage?: string } = {}) => {
        injectStyles();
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
                            border: 'none',
                            fontFamily: 'ui-sans-serif, system-ui, sans-serif'
                        }}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    </button>

                    {isOpen && (
                        <div style={{ position: 'relative', zIndex: 10000, fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}>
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

    renderInsightCard: (containerId: string, insightId: string = 'latest') => {
        injectStyles();
        const container = document.getElementById(containerId);
        if (!container) return;
        const root = ReactDOM.createRoot(container);
        root.render(
            <div className="logistics-ai-widget">
                <InsightCardWrapper insightId={insightId} />
            </div>
        );
    },

    renderSubscriptionList: (containerId: string) => {
        injectStyles();
        const container = document.getElementById(containerId);
        if (!container) return;
        const root = ReactDOM.createRoot(container);
        root.render(<SubscriptionListWrapper />);
    }
};

// Expose to window
(window as any).LogisticsAI = LogisticsAI;

export default LogisticsAI;
