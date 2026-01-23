import React from 'react';
import { BellRing, Trash2 } from 'lucide-react';
import { SubscriptionConfig } from '../types';

interface SubscriptionCardProps {
  subscription: SubscriptionConfig;
  onRemove?: (id: string) => void;
}

export const SubscriptionCard: React.FC<SubscriptionCardProps> = ({ subscription, onRemove }) => {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 flex items-start justify-between animate-fade-in">
      <div className="flex gap-3">
         <div className="bg-indigo-50 text-indigo-600 p-2 rounded-lg h-fit">
           <BellRing size={20} />
         </div>
         <div>
           <h4 className="font-bold text-slate-800 text-sm">{subscription.title}</h4>
           <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
             <span className="bg-slate-100 px-1.5 py-0.5 rounded">{subscription.frequency}</span>
             <span>通过 {subscription.channel || '系统推送'}</span>
           </div>
         </div>
      </div>
      {onRemove && (
        <button
          onClick={() => onRemove(subscription.id)}
          className="text-slate-300 hover:text-red-500 transition-colors p-1"
          aria-label="删除订阅"
        >
          <Trash2 size={16} />
        </button>
      )}
    </div>
  );
};
