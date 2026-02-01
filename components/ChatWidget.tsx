import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Message, MessageRole, PlanningStep, ChartDataPoint, SubscriptionConfig, ClarificationConfig, MessageFeedback } from '../types';
import { backendService } from '../services/backendService';
import { Send, X, Bot, User, BarChart2, BellRing, CheckCircle, Clock, HelpCircle, ArrowRight, ThumbsUp, ThumbsDown, MessageSquarePlus, CornerDownLeft, Sparkles, XCircle, Loader2 } from 'lucide-react';
import { PlanningView } from './PlanningView';
import { ChartComponent } from './ChartComponent';

interface ChatWidgetProps {
  onClose: () => void;
  startMessage?: string; // Auto-send message
  initialInput?: string; // Just populate input, don't send
  onSaveSubscription?: (sub: Omit<SubscriptionConfig, 'id'>) => void;
  onNavigateToAlerts?: () => void;
}

export const ChatWidget: React.FC<ChatWidgetProps> = ({ onClose, startMessage, initialInput, onSaveSubscription, onNavigateToAlerts }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: MessageRole.Model,
      content: '您好！我是您的物流运营助手。您可以询问关于**车辆装载率**、**进出港时效**或**分拨中心滞留**的问题。',
      timestamp: new Date(),
      feedback: { type: null, isCommentOpen: false, isSubmitted: false }
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasStartedRef = useRef(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, messages.map(m => m.feedback?.isCommentOpen).join(',')]); // Also scroll when feedback opens

  // Handle auto-send of startMessage
  useEffect(() => {
    if (startMessage && !hasStartedRef.current) {
      hasStartedRef.current = true;
      handleSend(startMessage);
    }
  }, [startMessage]);

  // Handle population of initialInput (Suggested Queries)
  useEffect(() => {
    if (initialInput) {
      setInput(initialInput);
      // Focus logic could go here if we had a ref to the textarea
    }
  }, [initialInput]);

  const parseResponse = (text: string): { 
    cleanText: string, 
    planningSteps: PlanningStep[] | undefined,
    chartData: ChartDataPoint[] | undefined,
    chartType: 'line' | 'bar' | 'pie' | undefined,
    subscription: SubscriptionConfig | undefined,
    clarification: ClarificationConfig | undefined
  } => {
    let cleanText = text;
    let planningSteps: PlanningStep[] | undefined;
    let chartData: ChartDataPoint[] | undefined;
    let chartType: 'line' | 'bar' | 'pie' | undefined;
    let subscription: SubscriptionConfig | undefined;
    let clarification: ClarificationConfig | undefined;

    // Extract Plan JSON
    const planRegex = /```json\s*([\s\S]*?)\s*```/;
    const planMatch = text.match(planRegex);
    if (planMatch && planMatch[1].includes('"plan"')) {
      try {
        const json = JSON.parse(planMatch[1]);
        if (json.plan) planningSteps = json.plan;
        // Remove plan from visible text
        cleanText = text.replace(planMatch[0], '').trim();
      } catch (e) { }
    }

    // Extract Chart JSON
    const chartRegex = /```chart\s*([\s\S]*?)\s*```/;
    const chartMatch = text.match(chartRegex);
    if (chartMatch) {
      try {
        const json = JSON.parse(chartMatch[1]);
        // Strict Validation: Ensure data array exists and has at least one VALID numeric value
        if (json.data && Array.isArray(json.data) && json.data.length > 0) {
           const hasValidData = json.data.some((d: any) => typeof d.value === 'number' || (typeof d.value === 'string' && !isNaN(parseFloat(d.value))));
           if (hasValidData) {
             chartData = json.data;
             chartType = json.type || 'line';
           }
        }
        // Remove chart from visible text
        cleanText = cleanText.replace(chartMatch[0], '').trim();
      } catch (e) { }
    }

    // Extract Subscription JSON
    const subRegex = /```subscription\s*([\s\S]*?)\s*```/;
    const subMatch = text.match(subRegex);
    if (subMatch) {
      try {
        subscription = JSON.parse(subMatch[1]);
        cleanText = cleanText.replace(subMatch[0], '').trim();
      } catch (e) { }
    }

    // Extract Clarification JSON
    const clarRegex = /```clarification\s*([\s\S]*?)\s*```/;
    const clarMatch = text.match(clarRegex);
    if (clarMatch) {
      try {
        clarification = JSON.parse(clarMatch[1]);
        cleanText = cleanText.replace(clarMatch[0], '').trim();
      } catch (e) { }
    }

    return { cleanText, planningSteps, chartData, chartType, subscription, clarification };
  };

  const handleSend = async (textOverride?: string) => {
    const textToSend = textOverride || input;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: MessageRole.User,
      content: textToSend,
      timestamp: new Date()
    };

    // Calculate history to send (previous messages + new user message)
    // We do this before setting state because setState is async/batched
    const historyToSend = [...messages, userMsg];

    setMessages(prev => [...prev, userMsg]);
    if (!textOverride) setInput(''); // Only clear input if manual send
    setIsLoading(true);

    const botMsgId = (Date.now() + 1).toString();
    // Add empty bot message immediately to act as placeholder/loading container
    setMessages(prev => [...prev, {
      id: botMsgId,
      role: MessageRole.Model,
      content: '',
      timestamp: new Date(),
      feedback: { type: null, isCommentOpen: false, isSubmitted: false },
      subscriptionStatus: 'pending' // Default to pending for new messages
    }]);

    try {
      await backendService.sendMessageStream(historyToSend, (streamText) => {
        const { cleanText, planningSteps, chartData, chartType, subscription, clarification } = parseResponse(streamText);
        
        setMessages(prev => prev.map(msg => {
          if (msg.id === botMsgId) {
            return {
              ...msg,
              content: cleanText,
              isPlanning: !!planningSteps,
              planningSteps: planningSteps,
              hasChart: !!chartData,
              chartData: chartData,
              chartType: chartType,
              hasSubscription: !!subscription,
              subscription: subscription,
              hasClarification: !!clarification,
              clarification: clarification
            };
          }
          return msg;
        }));
      });

      // After streaming is complete, perform side effects (like updating plan status)
      setMessages(prev => prev.map(msg => {
        if (msg.id === botMsgId && msg.planningSteps) {
          return {
            ...msg,
            planningSteps: msg.planningSteps?.map(step => ({ ...step, status: 'completed' }))
          };
        }
        return msg;
      }));
      // NOTE: Removed automatic onSaveSubscription call. Now handled by user UI action.

    } catch (error) {
      console.error(error);
      setMessages(prev => prev.map(msg => {
        if (msg.id === botMsgId) {
          return { ...msg, content: msg.content + "\n\n(网络连接异常，请重试。)" };
        }
        return msg;
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleOptionClick = (value: string) => {
    handleSend(value);
  };

  const handleViewAlerts = () => {
    if (onNavigateToAlerts) {
      onNavigateToAlerts();
    }
  };

  const handleEditAlert = () => {
    window.alert("编辑功能将在下个版本上线！");
  };
  
  // --- Subscription Action Handlers ---

  const handleAcceptSubscription = (msgId: string, sub: SubscriptionConfig) => {
    if (onSaveSubscription) {
      onSaveSubscription(sub);
      setMessages(prev => prev.map(msg => {
        if (msg.id === msgId) {
          return { ...msg, subscriptionStatus: 'accepted' };
        }
        return msg;
      }));
    }
  };

  const handleRejectSubscription = (msgId: string) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id === msgId) {
        return { ...msg, subscriptionStatus: 'rejected' };
      }
      return msg;
    }));
  };

  // --- Feedback Handlers ---

  const handleFeedback = (msgId: string, type: 'like' | 'dislike') => {
    const msg = messages.find(m => m.id === msgId);
    if (!msg) return;

    const newType = msg.feedback?.type === type ? null : type;
    backendService.sendFeedback(msgId, newType, msg.feedback?.comment || null);

    setMessages(prev => prev.map(m => {
      if (m.id === msgId) {
        // Toggle off if clicking same type
        return { ...m, feedback: { ...m.feedback, type: newType } };
      }
      return m;
    }));
  };

  const toggleComment = (msgId: string) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id === msgId) {
        return { 
          ...msg, 
          feedback: { 
            ...msg.feedback, 
            isCommentOpen: !msg.feedback?.isCommentOpen 
          } 
        };
      }
      return msg;
    }));
  };

  const handleCommentChange = (msgId: string, text: string) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id === msgId) {
        return { ...msg, feedback: { ...msg.feedback, comment: text } };
      }
      return msg;
    }));
  };

  const submitComment = (msgId: string) => {
    const msg = messages.find(m => m.id === msgId);
    if (!msg) return;

    backendService.sendFeedback(msgId, msg.feedback?.type || null, msg.feedback?.comment || null);

    setMessages(prev => prev.map(m => {
      if (m.id === msgId) {
        return { 
          ...m,
          feedback: { 
            ...m.feedback,
            isSubmitted: true, 
            isCommentOpen: false // Close input after submit
          } 
        };
      }
      return m;
    }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 flex flex-col md:max-w-md md:right-0 md:left-auto md:shadow-2xl animate-fade-in">
      <div className="bg-white px-4 py-3 flex items-center justify-between border-b border-slate-200 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-1.5 rounded-lg text-white">
            <Bot size={20} />
          </div>
          <div>
            <h2 className="font-bold text-slate-800">智能分析助手</h2>
            <p className="text-xs text-green-600 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
              在线
            </p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full" aria-label="关闭">
          <X size={24} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50">
        {messages.map((msg, index) => (
          <div key={msg.id} className={`flex ${msg.role === MessageRole.User ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[95%] ${msg.role === MessageRole.User ? 'flex flex-row-reverse' : 'flex'} gap-2`}>
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-1 ${
                msg.role === MessageRole.User ? 'bg-slate-200 text-slate-600' : 'bg-blue-100 text-blue-600'
              }`}>
                {msg.role === MessageRole.User ? <User size={16} /> : <Bot size={16} />}
              </div>

              <div className="flex flex-col w-full min-w-0">
                {msg.planningSteps && <PlanningView steps={msg.planningSteps} />}

                {/* Chat Bubble */}
                <div className={`rounded-2xl px-4 py-3 shadow-sm text-sm overflow-hidden ${
                  msg.role === MessageRole.User 
                    ? 'bg-blue-600 text-white rounded-tr-none' 
                    : 'bg-white border border-slate-100 rounded-tl-none text-slate-800'
                }`}>
                  {msg.role === MessageRole.User ? (
                    <p>{msg.content}</p>
                  ) : (
                    <>
                      {/* Loading Animation for empty content */}
                      {!msg.content && isLoading && index === messages.length - 1 ? (
                        <div className="flex gap-1.5 h-5 items-center px-1">
                          <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      ) : (
                        <div className="prose prose-sm prose-slate max-w-none prose-table:w-full prose-table:border-collapse prose-th:px-2 prose-th:py-1 prose-th:text-xs prose-th:bg-slate-50 prose-th:border prose-th:border-slate-200 prose-td:px-2 prose-td:py-1 prose-td:text-xs prose-td:border prose-td:border-slate-200">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              p: ({node, ...props}) => <p className="mb-2 last:mb-0 leading-relaxed break-words" {...props} />,
                              strong: ({node, ...props}) => <strong className="font-bold" {...props} />,
                              ul: ({node, ...props}) => <ul className="list-disc ml-4 mb-2 space-y-1" {...props} />,
                              ol: ({node, ...props}) => <ol className="list-decimal ml-4 mb-2 space-y-1" {...props} />,
                              li: ({node, ...props}) => <li className="pl-1" {...props} />,
                              h1: ({node, ...props}) => <h3 className="text-lg font-bold mt-3 mb-2" {...props} />,
                              h2: ({node, ...props}) => <h4 className="text-base font-bold mt-2 mb-1" {...props} />,
                              h3: ({node, ...props}) => <h5 className="text-sm font-bold mt-2 mb-1" {...props} />,
                              a: ({node, ...props}) => <a className="text-blue-600 underline hover:text-blue-800" {...props} />,
                              blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-slate-200 pl-4 italic text-slate-500 my-2" {...props} />,
                              table: ({node, ...props}) => <div className="overflow-x-auto my-2 rounded-lg border border-slate-200"><table className="min-w-full text-left text-xs" {...props} /></div>,
                              thead: ({node, ...props}) => <thead className="bg-slate-50 font-semibold text-slate-700" {...props} />,
                              th: ({node, ...props}) => <th className="px-3 py-2 border-b border-slate-200 whitespace-nowrap" {...props} />,
                              td: ({node, ...props}) => <td className="px-3 py-2 border-b border-slate-100 last:border-0" {...props} />,
                            }}
                          >
                            {msg.content}
                          </ReactMarkdown>
                        </div>
                      )}

                      {/* Feedback Controls for Model messages (only show when content exists) */}
                      {msg.content && msg.role === MessageRole.Model && msg.id !== 'welcome' && !isLoading && (
                        <div className="mt-3 pt-2 border-t border-slate-100 flex items-center gap-3">
                          <button 
                            onClick={() => handleFeedback(msg.id, 'like')}
                            className={`p-1 rounded hover:bg-slate-100 transition-colors ${msg.feedback?.type === 'like' ? 'text-green-600' : 'text-slate-400'}`}
                            title="点赞"
                            aria-label="点赞"
                            aria-pressed={msg.feedback?.type === 'like'}
                          >
                            <ThumbsUp size={14} />
                          </button>
                          <button 
                            onClick={() => handleFeedback(msg.id, 'dislike')}
                            className={`p-1 rounded hover:bg-slate-100 transition-colors ${msg.feedback?.type === 'dislike' ? 'text-red-500' : 'text-slate-400'}`}
                            title="点踩"
                            aria-label="点踩"
                            aria-pressed={msg.feedback?.type === 'dislike'}
                          >
                            <ThumbsDown size={14} />
                          </button>
                          <button 
                            onClick={() => toggleComment(msg.id)}
                            className={`p-1 rounded hover:bg-slate-100 transition-colors flex items-center gap-1 ${msg.feedback?.isCommentOpen || msg.feedback?.comment ? 'text-blue-600' : 'text-slate-400'}`}
                            title="提供建议"
                            aria-label="提供建议"
                          >
                            <MessageSquarePlus size={14} />
                            {(msg.feedback?.isCommentOpen || msg.feedback?.isSubmitted) && <span className="text-[10px]">建议</span>}
                          </button>
                          
                          {msg.feedback?.isSubmitted && (
                            <span className="text-[10px] text-green-600 ml-auto flex items-center gap-1">
                              <CheckCircle size={10} /> 已反馈
                            </span>
                          )}
                        </div>
                      )}
                      
                      {/* Suggestion Textarea */}
                      {msg.content && msg.role === MessageRole.Model && msg.feedback?.isCommentOpen && (
                        <div className="mt-2 animate-fade-in">
                          <textarea
                            value={msg.feedback.comment || ''}
                            onChange={(e) => handleCommentChange(msg.id, e.target.value)}
                            placeholder="请告诉我们如何改进这个回答..."
                            className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none resize-none"
                            rows={2}
                            aria-label="输入您的建议"
                          />
                          <div className="flex justify-end mt-1 gap-2">
                             <button 
                              onClick={() => toggleComment(msg.id)}
                              className="text-xs text-slate-400 hover:text-slate-600"
                             >
                               取消
                             </button>
                             <button 
                              onClick={() => submitComment(msg.id)}
                              className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700"
                             >
                               提交
                             </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {msg.hasClarification && msg.clarification && (
                   <div className="mt-2 ml-1 animate-fade-in">
                      <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">
                        <HelpCircle size={12} />
                        需要确认
                      </div>
                      <p className="text-sm text-slate-700 font-medium mb-2 pl-1">
                        {msg.clarification.question}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {msg.clarification.options.map((option, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleOptionClick(option.value)}
                            className="px-3 py-1.5 bg-white border border-blue-200 text-blue-600 text-xs font-medium rounded-full shadow-sm hover:bg-blue-50 active:scale-95 transition-all"
                          >
                            {option.label}
                          </button>
                        ))}
                        <button
                          onClick={() => handleOptionClick("跳过确认，直接看大致数据")}
                          className="px-3 py-1.5 bg-slate-100 border border-slate-200 text-slate-500 text-xs font-medium rounded-full shadow-sm hover:bg-slate-200 active:scale-95 transition-all"
                        >
                          跳过
                        </button>
                      </div>
                   </div>
                )}

                {msg.hasChart && msg.chartData && msg.chartData.length > 0 && (
                  <div className="mt-2 bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
                    <div className="flex items-center gap-2 mb-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      <BarChart2 size={14} />
                      AI生成图表
                    </div>
                    <ChartComponent data={msg.chartData} type={msg.chartType} />
                  </div>
                )}

                {msg.hasSubscription && msg.subscription && msg.subscriptionStatus !== 'rejected' && (
                  <div className={`mt-2 rounded-xl border p-4 shadow-sm animate-fade-in ${
                    msg.subscriptionStatus === 'accepted' ? 'bg-green-50 border-green-200' : 'bg-indigo-50 border-indigo-200'
                  }`}>
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-full ${
                         msg.subscriptionStatus === 'accepted' ? 'bg-green-100 text-green-600' : 'bg-indigo-100 text-indigo-600'
                      }`}>
                        {msg.subscriptionStatus === 'accepted' ? <CheckCircle size={20} /> : <Sparkles size={20} />}
                      </div>
                      <div className="flex-1">
                        <h4 className={`font-bold text-sm ${
                           msg.subscriptionStatus === 'accepted' ? 'text-green-800' : 'text-indigo-800'
                        }`}>
                          {msg.subscriptionStatus === 'accepted' ? '订阅已创建' : '建议：添加监控提醒'}
                        </h4>
                        <p className={`text-xs mt-1 ${
                           msg.subscriptionStatus === 'accepted' ? 'text-green-700' : 'text-indigo-700'
                        }`}>
                          {msg.subscriptionStatus === 'accepted' ? '您将收到以下更新：' : 'AI 发现该指标波动较大，建议添加监控：'}
                        </p>
                        
                        <div className="mt-2 bg-white/60 rounded-lg p-2 border border-white/50">
                           <div className="font-semibold text-slate-800 text-sm">{msg.subscription.title}</div>
                           <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                             <Clock size={12} />
                             {msg.subscription.frequency}
                           </div>
                        </div>

                        {/* Action Buttons for Pending State */}
                        {msg.subscriptionStatus === 'pending' ? (
                          <div className="mt-3 flex gap-2">
                             <button 
                               onClick={() => handleAcceptSubscription(msg.id, msg.subscription!)}
                               className="text-xs font-medium bg-indigo-600 text-white px-3 py-1.5 rounded-md hover:bg-indigo-700 transition-colors shadow-sm"
                             >
                               添加提醒
                             </button>
                             <button 
                               onClick={() => handleRejectSubscription(msg.id)}
                               className="text-xs font-medium bg-white text-slate-600 border border-slate-200 px-3 py-1.5 rounded-md hover:bg-slate-50 transition-colors"
                             >
                               不需要
                             </button>
                          </div>
                        ) : (
                          // Accepted State Actions
                          msg.subscriptionStatus === 'accepted' && (
                            <div className="mt-3 flex gap-2">
                              <button 
                                onClick={handleViewAlerts}
                                className="text-xs font-medium bg-green-600 text-white px-3 py-1.5 rounded-md hover:bg-green-700 transition-colors flex items-center gap-1"
                              >
                                查看所有提醒 <ArrowRight size={12} />
                              </button>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 bg-white border-t border-slate-200">
        <div className="flex gap-2 items-end bg-slate-100 p-2 rounded-xl focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="询问关于装载率、分拨中心延误、滞留..."
            className="flex-1 bg-transparent border-none focus:ring-0 resize-none max-h-32 min-h-[44px] py-2.5 px-2 text-sm text-slate-800 placeholder:text-slate-400"
            rows={1}
            aria-label="输入消息"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className="p-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors mb-0.5"
            aria-label={isLoading ? "正在发送" : "发送消息"}
          >
            {isLoading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
          </button>
        </div>
        <p className="text-[10px] text-center text-slate-400 mt-2">
          AI生成内容可能存在误差，请核实重要数据。
        </p>
      </div>
    </div>
  );
};
