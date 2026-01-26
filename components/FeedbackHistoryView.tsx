import React, { useState, useEffect } from 'react';
import { backendService } from '../services/backendService';
import { FeedbackRecord } from '../types';
import { ThumbsUp, ThumbsDown, MessageSquare, Calendar, Loader2 } from 'lucide-react';

export const FeedbackHistoryView = () => {
  const [feedbackList, setFeedbackList] = useState<FeedbackRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadFeedback();
  }, []);

  const loadFeedback = async () => {
    setLoading(true);
    const data = await backendService.getFeedbackHistory();
    setFeedbackList(data);
    setLoading(false);
  };

  return (
    <div className="animate-fade-in pb-20">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-bold text-slate-800">反馈历史</h2>
           <p className="text-slate-500 text-sm mt-1">查看您对 AI 回复的历史评价</p>
        </div>
      </div>

      {loading ? (
          <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-blue-600" size={32} />
          </div>
      ) : feedbackList.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300 text-slate-400">
              暂无反馈记录
          </div>
      ) : (
          <div className="space-y-4">
              {feedbackList.map((item) => (
                  <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                      <div className="flex justify-between items-start">
                          <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-full ${item.feedback_type === 'like' ? 'bg-green-100 text-green-600' : item.feedback_type === 'dislike' ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-500'}`}>
                                  {item.feedback_type === 'like' ? <ThumbsUp size={16} /> : item.feedback_type === 'dislike' ? <ThumbsDown size={16} /> : <MessageSquare size={16} />}
                              </div>
                              <div>
                                  <h4 className="font-bold text-slate-800 text-sm">
                                      {item.feedback_type === 'like' ? '点赞' : item.feedback_type === 'dislike' ? '点踩' : '仅评论'}
                                  </h4>
                                  <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                                      <Calendar size={10} />
                                      {new Date(item.created_at).toLocaleString()}
                                  </div>
                              </div>
                          </div>
                      </div>

                      {item.comment && (
                          <div className="mt-3 bg-slate-50 p-3 rounded-lg text-sm text-slate-700">
                              <span className="font-bold text-slate-500 text-xs block mb-1">评论内容:</span>
                              {item.comment}
                          </div>
                      )}

                      <div className="mt-2 text-xs text-slate-400 font-mono">
                          Message ID: {item.message_id}
                      </div>
                  </div>
              ))}
          </div>
      )}
    </div>
  );
};
