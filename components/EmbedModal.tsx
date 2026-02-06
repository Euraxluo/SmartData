import React, { useState } from 'react';
import { X, Code, Copy, Check } from 'lucide-react';

interface EmbedModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EmbedModal: React.FC<EmbedModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Dynamically get the current origin to generate the script URL
  const scriptUrl = `${window.location.origin}/embed.js`;
  const codeSnippet = `
<!-- Add this to your HTML body -->
<script src="${scriptUrl}"></script>
<script>
  window.onload = function() {
    if (window.LogisticsAI) {
      window.LogisticsAI.init({
        apiUrl: '${window.location.origin}/api'
      });

      // Example: Render Chat Widget
      window.LogisticsAI.renderChat('chat-container');
    }
  };
</script>

<!-- Container for Chat -->
<div id="chat-container"></div>
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(codeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <Code size={20} className="text-blue-600" />
            集成与嵌入
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100" aria-label="关闭">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600">
            将智能问数助手嵌入到您的现有业务系统或网站中。只需复制以下代码并粘贴到您的 HTML 文件中即可。
          </p>

          <div className="relative">
            <div className="absolute top-2 right-2">
              <button
                onClick={handleCopy}
                className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded transition-colors ${copied ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'}`}
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? '已复制' : '复制'}
              </button>
            </div>
            <pre className="bg-slate-900 text-slate-300 p-4 rounded-lg text-xs font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed">
              {codeSnippet.trim()}
            </pre>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-lg p-3">
             <h4 className="text-xs font-bold text-blue-800 mb-1">可用组件</h4>
             <ul className="text-xs text-blue-700 list-disc list-inside space-y-1">
               <li><code>renderChat(containerId, options)</code> - 悬浮聊天助手</li>
               <li><code>renderInsightCard(containerId, insight)</code> - 单个洞察卡片</li>
               <li><code>renderSubscriptionList(containerId, subscriptions)</code> - 订阅管理列表</li>
             </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
