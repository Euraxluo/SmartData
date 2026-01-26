import React, { useState, useEffect } from 'react';
import { backendService, FeedbackRecord } from '../services/backendService';
import { ThumbsUp, ThumbsDown, MessageSquare, Loader2 } from 'lucide-react';

export const FeedbackView = () => {
  const [feedbacks, setFeedbacks] = useState<FeedbackRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadFeedback();
  }, []);

  const loadFeedback = async () => {
    setLoading(true);
    const data = await backendService.getFeedbackList();
    setFeedbacks(data);
    setLoading(false);
  };

  return (
    <div className="animate-fade-in pb-20">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800">用户反馈记录</h2>
        <p className="text-slate-500 text-sm mt-1">查看用户对 AI 回复的评价与建议</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
            <Loader2 className="animate-spin text-blue-600" size={32} />
        </div>
      ) : (
        <div className="space-y-4">
            {feedbacks.length === 0 ? (
                <div className="text-center py-10 bg-white rounded-xl border border-dashed border-slate-300 text-slate-400">
                    暂无反馈记录。
                </div>
            ) : (
                feedbacks.map(item => (
                    <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                        <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-2">
                                {item.feedback_type === 'like' && <div className="p-1 bg-green-100 text-green-600 rounded"><ThumbsUp size={16}/></div>}
                                {item.feedback_type === 'dislike' && <div className="p-1 bg-red-100 text-red-600 rounded"><ThumbsDown size={16}/></div>}
                                {!item.feedback_type && <div className="p-1 bg-slate-100 text-slate-400 rounded"><MessageSquare size={16}/></div>}
                                <span className="font-bold text-slate-700 text-sm">
                                    {item.feedback_type === 'like' ? '点赞' : item.feedback_type === 'dislike' ? '点踩' : '仅评论'}
                                </span>
                            </div>
                            <span className="text-xs text-slate-400">{new Date(item.created_at).toLocaleString()}</span>
                        </div>
                        {item.comment && (
                            <div className="bg-slate-50 p-3 rounded-lg text-sm text-slate-700 border border-slate-100">
                                {item.comment}
                            </div>
                        )}
                        <div className="mt-2 text-[10px] text-slate-400 font-mono">
                            Message ID: {item.message_id}
                        </div>
                    </div>
                ))
            )}
        </div>
      )}
    </div>
  );
};
