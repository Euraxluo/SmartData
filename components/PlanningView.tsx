import React, { useState } from 'react';
import { PlanningStep } from '../types';
import { CheckCircle2, Circle, Loader2, ChevronDown, BrainCircuit, Database, GitBranch } from 'lucide-react';

interface PlanningViewProps {
  steps: PlanningStep[];
}

export const PlanningView: React.FC<PlanningViewProps> = ({ steps }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedStepId, setExpandedStepId] = useState<number | null>(null);

  if (!steps || steps.length === 0) return null;

  const completedCount = steps.filter(s => s.status === 'completed').length;
  const isThinking = steps.some(s => s.status === 'loading' || s.status === 'pending');

  const toggleStep = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    setExpandedStepId(expandedStepId === id ? null : id);
  };

  return (
    <div className="mb-4 animate-fade-in">
      {/* Main Collapsible Header (The "Think Block") */}
      <div 
        onClick={() => setIsExpanded(!isExpanded)}
        className={`bg-slate-50 border border-slate-200 rounded-lg overflow-hidden cursor-pointer transition-all duration-200 hover:border-blue-200 hover:shadow-sm group ${isExpanded ? 'rounded-b-none border-b-0' : ''}`}
      >
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`p-1.5 rounded-md ${isThinking ? 'bg-blue-100 text-blue-600 animate-pulse' : 'bg-slate-200 text-slate-500'}`}>
              {isThinking ? <Loader2 size={16} className="animate-spin" /> : <BrainCircuit size={16} />}
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">
                智能推理过程
                {isThinking && <span className="text-[10px] font-normal text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">思考中...</span>}
              </h3>
              {!isExpanded && (
                <p className="text-[11px] text-slate-500 mt-0.5">
                  已规划 {steps.length} 个分析步骤 • {completedCount}/{steps.length} 已完成
                </p>
              )}
            </div>
          </div>
          <ChevronDown 
            size={16} 
            className={`text-slate-400 transition-transform duration-200 group-hover:text-slate-600 ${isExpanded ? 'rotate-180' : ''}`} 
          />
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="bg-white border border-t-0 border-slate-200 rounded-b-lg p-2 shadow-sm space-y-1">
          {steps.map((step, index) => {
            const isStepExpanded = expandedStepId === index;
            const hasDetails = step.details && (step.details.dataSource || step.details.reasoning);

            return (
              <div 
                key={index} 
                className={`rounded-md transition-colors ${hasDetails ? 'hover:bg-slate-50 cursor-pointer' : ''}`}
                onClick={(e) => hasDetails && toggleStep(e, index)}
              >
                {/* Step Header */}
                <div className="flex items-start gap-3 p-2">
                  <div className="flex-shrink-0 mt-0.5">
                    {step.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                    {step.status === 'loading' && <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />}
                    {step.status === 'pending' && <Circle className="w-4 h-4 text-slate-300" />}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className={`text-sm font-medium ${step.status === 'pending' ? 'text-slate-400' : 'text-slate-700'}`}>
                        {step.title}
                      </span>
                      {hasDetails && (
                        <ChevronDown size={12} className={`text-slate-300 transition-transform ${isStepExpanded ? 'rotate-180' : ''}`} />
                      )}
                    </div>
                    {step.description && !isStepExpanded && (
                      <p className="text-xs text-slate-500 mt-0.5 truncate">{step.description}</p>
                    )}
                  </div>
                </div>

                {/* Step Details (Accordion) */}
                {hasDetails && isStepExpanded && (
                  <div className="px-9 pb-3 pt-0 animate-fade-in">
                    <div className="bg-slate-50 rounded border border-slate-100 p-2.5 space-y-2 text-xs">
                      {step.details?.dataSource && (
                        <div className="flex gap-2">
                          <Database size={12} className="text-indigo-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider mb-0.5">数据源</span>
                            <code className="text-indigo-700 bg-indigo-50 px-1 py-0.5 rounded border border-indigo-100 font-mono break-all">
                              {step.details.dataSource}
                            </code>
                          </div>
                        </div>
                      )}
                      
                      {step.details?.reasoning && (
                         <div className="flex gap-2">
                           <GitBranch size={12} className="text-amber-500 mt-0.5 flex-shrink-0" />
                           <div>
                             <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider mb-0.5">推理逻辑</span>
                             <p className="text-slate-600 leading-relaxed">
                               {step.details.reasoning}
                             </p>
                           </div>
                         </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};