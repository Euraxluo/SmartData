import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Insight } from '../types';
import { ChevronDown, AlertTriangle, TrendingUp, Info, MessageSquare, ThumbsUp, ThumbsDown } from 'lucide-react';

interface InsightCardProps {
  insight: Insight;
  onAskDetails?: (insight: Insight) => void;
  onFeedback?: (id: string, type: 'like' | 'dislike' | null) => void;
}

export const InsightCard: React.FC<InsightCardProps> = ({ insight, onAskDetails, onFeedback }) => {
  const [expanded, setExpanded] = useState(false);
  const [feedback, setFeedback] = useState<'like' | 'dislike' | null>(null);

  // Helper to get icon and color based on level
  const getStyle = () => {
    switch (insight.level) {
      case 'warning':
        return { icon: AlertTriangle, bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700', iconColor: 'text-orange-500' };
      case 'success':
        return { icon: TrendingUp, bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700', iconColor: 'text-green-500' };
      default:
        return { icon: Info, bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', iconColor: 'text-blue-500' };
    }
  };

  const style = getStyle();
  const Icon = style.icon;

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault(); 
    setExpanded(!expanded);
  };

  const handleAskDetailsClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent potential bubbling if architecture changes
    if (onAskDetails) {
      onAskDetails(insight);
    }
  };

  const handleFeedbackClick = (type: 'like' | 'dislike', e: React.MouseEvent) => {
    e.stopPropagation();
    const newType = feedback === type ? null : type;
    setFeedback(newType);
    if (onFeedback) {
      onFeedback(insight.id, newType);
    }
  };

  return (
    <div className={`mb-4 rounded-xl border ${style.border} ${style.bg} shadow-sm overflow-hidden transition-all duration-200`}>
      <div
        className="p-4 cursor-pointer active:scale-[0.99] transition-transform outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-inset"
        onClick={handleToggle}
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded(!expanded); } }}
      >
        <div className="flex items-start justify-between pointer-events-none">
          <div className="flex gap-3">
            <div className={`mt-0.5 p-1.5 rounded-full bg-white/60 ${style.iconColor}`}>
              <Icon size={18} />
            </div>
            <div>
              <h3 className={`font-semibold ${style.text} text-sm leading-tight`}>{insight.title}</h3>
              <p className="text-xs text-slate-500 mt-1">{insight.date}</p>
            </div>
          </div>
          <button 
            type="button"
            className={`text-slate-400 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
            tabIndex={-1} 
            aria-hidden="true"
          >
             <ChevronDown size={20} />
          </button>
        </div>
        
        <div className={`mt-3 text-sm text-slate-700 leading-relaxed overflow-hidden transition-all duration-300 ${expanded ? 'max-h-96 opacity-100' : 'max-h-12 opacity-80'}`}>
          <div className="prose prose-sm prose-slate max-w-none">
            <ReactMarkdown
              components={{
                p: ({node, ...props}) => <p className="mb-1 last:mb-0" {...props} />,
                strong: ({node, ...props}) => <strong className="font-bold text-slate-900" {...props} />,
                ul: ({node, ...props}) => <ul className="list-disc ml-4 mb-1 space-y-0.5" {...props} />,
                ol: ({node, ...props}) => <ol className="list-decimal ml-4 mb-1 space-y-0.5" {...props} />,
                li: ({node, ...props}) => <li className="pl-1" {...props} />,
                h1: ({node, ...props}) => <h4 className="font-bold mt-2 mb-1" {...props} />,
                h2: ({node, ...props}) => <h4 className="font-bold mt-2 mb-1" {...props} />,
                h3: ({node, ...props}) => <h5 className="font-bold mt-1 mb-1" {...props} />,
              }}
            >
              {insight.content}
            </ReactMarkdown>
          </div>
          {!expanded && <div className={`absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-${style.bg.replace('bg-', '')} to-transparent pointer-events-none`} />}
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 animate-fade-in">
           <div className="pt-3 border-t border-slate-200/50 flex justify-between items-center">
             <div className="flex gap-2">
               <button
                 onClick={(e) => handleFeedbackClick('like', e)}
                 className={`p-1.5 rounded-lg transition-colors ${feedback === 'like' ? 'bg-white/80 text-green-600 shadow-sm' : 'text-slate-400 hover:bg-white/50'}`}
                 title="有用"
                 aria-label="有用"
               >
                 <ThumbsUp size={16} />
               </button>
               <button
                 onClick={(e) => handleFeedbackClick('dislike', e)}
                 className={`p-1.5 rounded-lg transition-colors ${feedback === 'dislike' ? 'bg-white/80 text-red-500 shadow-sm' : 'text-slate-400 hover:bg-white/50'}`}
                 title="无用"
                 aria-label="无用"
               >
                 <ThumbsDown size={16} />
               </button>
             </div>

             <button 
               type="button"
               onClick={handleAskDetailsClick}
               className="text-xs font-medium text-blue-600 flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-white/50 active:bg-blue-100 transition-colors"
             >
               <MessageSquare size={14} />
               询问详情
             </button>
          </div>
        </div>
      )}
    </div>
  );
};
