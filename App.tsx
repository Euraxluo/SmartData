import React, { useState, useEffect } from 'react';
import { Insight, SubscriptionConfig } from './types';
import { InsightCard } from './components/InsightCard';
import { ChatWidget } from './components/ChatWidget';
import { SkillsView } from './components/SkillsView';
import { ComplianceView } from './components/ComplianceView';
import { DataCatalogView } from './components/DataCatalogView';
import { SubscriptionCard } from './components/SubscriptionCard';
import { EmbedModal } from './components/EmbedModal';
import { FeedbackView } from './components/FeedbackView';
import { backendService } from './services/backendService';
import { LayoutDashboard, Bell, MessageSquareText, Menu, Search, UserCircle, X, Settings, LogOut, ChevronRight, History, Clock, BellRing, Sparkles, AlertCircle, BrainCircuit, ShieldCheck, Database, Code } from 'lucide-react';

// --- Sub-Components for Views ---

interface ViewProps {
  onOpenChat: () => void;
  onPopulateChat: (text: string) => void;
  onAskDetails: (insight: Insight) => void;
  onFeedback: (id: string, type: 'like' | 'dislike' | null) => void;
  insights: Insight[];
}

const HomeView = ({ onOpenChat, onPopulateChat, onAskDetails, onFeedback, insights }: ViewProps) => (
  <div className="animate-fade-in">
    {/* Prototype Banner */}
    <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-6 flex items-start gap-3">
      <AlertCircle className="text-orange-500 shrink-0 mt-0.5" size={18} />
      <div>
        <h3 className="text-sm font-bold text-orange-800">原型演示系统</h3>
        <p className="text-xs text-orange-700 mt-1">
          当前数据均为模拟演示数据，AI 回复基于预设逻辑生成。
        </p>
      </div>
    </div>

    {/* Welcome Section */}
    <div className="mb-6">
      <h2 className="text-2xl font-bold text-slate-800">早上好，刘经理</h2>
      <p className="text-slate-500 text-sm mt-1">这是浙江省区的今日运营日报。</p>
    </div>

    {/* Quick Search Bar */}
    <div 
      role="button"
      tabIndex={0}
      className="mb-8 bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex items-center gap-3 text-slate-400 cursor-pointer hover:border-blue-300 active:bg-slate-50 transition-colors"
      onClick={onOpenChat}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenChat();
        }
      }}
    >
      <Search size={20} />
      <span className="text-sm">查询省区装载率、时效或滞留...</span>
    </div>

    {/* Insights Feed */}
    <section>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-slate-700 flex items-center gap-2">
          <span className="w-1 h-5 bg-blue-600 rounded-full"></span>
          今日洞察
        </h3>
        <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-md flex items-center gap-1">
          <Sparkles size={10} /> AI 生成
        </span>
      </div>
      
      <div className="space-y-4">
        {insights.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">正在分析运营数据...</div>
        ) : (
            insights.map(insight => (
            <InsightCard
                key={insight.id}
                insight={insight}
                onAskDetails={onAskDetails}
                onFeedback={onFeedback}
            />
            ))
        )}
      </div>
    </section>

    {/* Suggested Queries */}
    <section className="mt-8">
       <h3 className="font-bold text-slate-700 mb-4 text-sm uppercase tracking-wide opacity-70">推荐提问</h3>
       <div className="flex flex-wrap gap-2">
         {['📉 为什么浙江省装载率下降了？', '🚛 查看杭州分拨中心出港延误', '⚠️ 宁波分拨有滞留吗？'].map((q, i) => (
           <button 
            key={i}
            type="button"
            onClick={() => onPopulateChat(q)}
            className="px-4 py-2 bg-white border border-slate-200 rounded-full text-sm text-slate-600 shadow-sm active:scale-95 transition-all hover:border-blue-300 hover:text-blue-600"
           >
             {q}
           </button>
         ))}
       </div>
    </section>
  </div>
);

interface AlertsViewProps {
  onAskDetails: (insight: Insight) => void;
  onFeedback: (id: string, type: 'like' | 'dislike' | null) => void;
  subscriptions: SubscriptionConfig[];
  onRemoveSubscription: (id: string) => void;
  insights: Insight[];
}

const AlertsView = ({ onAskDetails, onFeedback, subscriptions, onRemoveSubscription, insights }: AlertsViewProps) => (
  <div className="animate-fade-in space-y-6">
    <div className="flex items-center justify-between">
      <h2 className="text-2xl font-bold text-slate-800">通知消息</h2>
      <button className="text-sm text-blue-600 font-medium">全部已读</button>
    </div>
    
    {/* Active Subscriptions Section */}
    {subscriptions.length > 0 && (
      <section>
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Clock size={14} /> 活跃订阅
        </h3>
        <div className="space-y-3">
          {subscriptions.map((sub) => (
            <SubscriptionCard
                key={sub.id}
                subscription={sub}
                onRemove={onRemoveSubscription}
            />
          ))}
        </div>
      </section>
    )}

    <section>
      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">最近提醒</h3>
      <div className="space-y-4">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 flex gap-4 items-start">
          <div className="bg-red-100 text-red-600 p-2 rounded-full"><Bell size={20} /></div>
          <div>
            <h3 className="font-bold text-slate-800">系统维护通知</h3>
            <p className="text-sm text-slate-600 mt-1">系统将于今晚 02:00 进行例行维护，预计暂停服务 30 分钟。</p>
            <p className="text-xs text-slate-400 mt-2">10分钟前</p>
          </div>
        </div>
        {insights.filter(i => i.level === 'warning').map(insight => (
          <InsightCard 
            key={insight.id + '_alert'} 
            insight={insight} 
            onAskDetails={onAskDetails}
            onFeedback={onFeedback}
          />
        ))}
      </div>
    </section>
  </div>
);

const ProfileView = ({ onOpenEmbed, onViewFeedback }: { onOpenEmbed: () => void, onViewFeedback: () => void }) => (
  <div className="animate-fade-in">
    <h2 className="text-2xl font-bold text-slate-800 mb-6">用户资料</h2>
    
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mb-6">
      <div className="h-24 bg-gradient-to-r from-blue-600 to-indigo-600"></div>
      <div className="px-6 pb-6">
        <div className="relative -mt-10 mb-4">
          <div className="w-20 h-20 rounded-full bg-white p-1">
             <div className="w-full h-full rounded-full bg-slate-200 flex items-center justify-center text-slate-500 text-2xl font-bold border border-slate-100">
               刘
             </div>
          </div>
        </div>
        <h3 className="text-xl font-bold text-slate-800">刘建国</h3>
        <p className="text-slate-500">省区经理 • 浙江省区</p>
      </div>
    </div>

    <div className="space-y-3">
      <button onClick={onOpenEmbed} className="w-full flex items-center justify-between p-4 bg-white rounded-xl border border-slate-200 shadow-sm active:bg-slate-50 transition-colors">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-slate-50 text-indigo-600">
              <Code size={20} />
            </div>
            <span className="font-medium text-slate-700">系统集成 (Embed)</span>
          </div>
          <ChevronRight size={18} className="text-slate-300" />
      </button>

      <button onClick={onViewFeedback} className="w-full flex items-center justify-between p-4 bg-white rounded-xl border border-slate-200 shadow-sm active:bg-slate-50 transition-colors">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-slate-50 text-slate-600">
              <MessageSquareText size={20} />
            </div>
            <span className="font-medium text-slate-700">反馈记录</span>
          </div>
          <ChevronRight size={18} className="text-slate-300" />
      </button>

      {[
        { icon: Settings, label: '账号设置' },
        { icon: History, label: '查询历史' },
        { icon: Bell, label: '通知偏好' },
        { icon: LogOut, label: '退出登录', color: 'text-red-500' }
      ].map((item, i) => (
        <button key={i} className="w-full flex items-center justify-between p-4 bg-white rounded-xl border border-slate-200 shadow-sm active:bg-slate-50 transition-colors">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg bg-slate-50 ${item.color || 'text-slate-600'}`}>
              <item.icon size={20} />
            </div>
            <span className={`font-medium ${item.color || 'text-slate-700'}`}>{item.label}</span>
          </div>
          <ChevronRight size={18} className="text-slate-300" />
        </button>
      ))}
    </div>
  </div>
);

const Sidebar = ({ isOpen, onClose, onNavigate, activeTab }: { isOpen: boolean; onClose: () => void; onNavigate: (view: string) => void, activeTab: string }) => {
  const menuItems = [
    { label: '仪表盘', value: 'home', icon: LayoutDashboard },
    { label: '数据资产', value: 'data', icon: Database },
    { label: '通知消息', value: 'alerts', icon: Bell },
    { label: '技能管理', value: 'skills', icon: BrainCircuit },
    { label: '合规检查', value: 'compliance', icon: ShieldCheck },
    { label: '个人资料', value: 'profile', icon: UserCircle },
    { label: '设置', value: 'profile', icon: Settings } // Redirect to profile for now
  ];

  return (
    <>
      {/* Mobile Overlay */}
      <div 
        className={`md:hidden fixed inset-0 bg-black/50 z-40 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Sidebar Drawer/Static */}
      <div className={`fixed inset-y-0 left-0 w-64 bg-white z-50 shadow-xl md:shadow-none md:border-r md:border-slate-200 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        <div className="p-4 border-b border-slate-100 flex justify-between items-center h-[65px]">
          <h2 className="font-bold text-lg text-slate-800">智能问数</h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 active:bg-slate-200 rounded-full transition-colors md:hidden" aria-label="关闭菜单"><X size={24} /></button>
        </div>
        <div className="p-4 space-y-2">
          {menuItems.map((item, idx) => (
             <button 
               key={idx} 
               onClick={() => {
                 onNavigate(item.value);
                 onClose();
               }}
               className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${activeTab === item.value ? 'bg-blue-50 text-blue-600' : 'hover:bg-slate-50 active:bg-blue-50 text-slate-700'}`}
             >
               <item.icon size={20} className={activeTab === item.value ? "opacity-100" : "opacity-70"} />
               {item.label}
             </button>
          ))}
        </div>
        <div className="absolute bottom-4 left-4 right-4">
          <div className="p-3 bg-blue-50 rounded-lg text-xs text-blue-700">
             智能问数 (原型演示)<br/>
             v1.0.1
          </div>
        </div>
      </div>
    </>
  );
};

// --- Main App Component ---

function App() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('home');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEmbedModalOpen, setIsEmbedModalOpen] = useState(false);
  const [chatInitialMessage, setChatInitialMessage] = useState<string>('');
  const [chatInitialInput, setChatInitialInput] = useState<string>('');
  
  // State
  const [subscriptions, setSubscriptions] = useState<SubscriptionConfig[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);

  useEffect(() => {
    backendService.getSubscriptions().then(setSubscriptions);
    backendService.getInsights().then(setInsights);
  }, []);

  const handleOpenChat = (initialMsg: string = '') => {
    setChatInitialMessage(initialMsg);
    setChatInitialInput(''); // Clear input populated state
    setIsChatOpen(true);
  };

  const handlePopulateChat = (text: string) => {
    setChatInitialInput(text);
    setChatInitialMessage(''); // Don't auto-send
    setIsChatOpen(true);
  };

  const handleAskDetails = (insight: Insight) => {
    handleOpenChat(`请帮我详细分析一下这条洞察： "${insight.title}"`);
  };

  const handleInsightFeedback = (id: string, type: 'like' | 'dislike' | null) => {
      backendService.sendFeedback(id, type, null);
  };
  
  const handleSaveSubscription = async (subscription: Omit<SubscriptionConfig, 'id'>) => {
    // Check duplicates locally first
    if (subscriptions.some(s => s.title === subscription.title)) return;

    const savedSub = await backendService.saveSubscription(subscription);
    if (savedSub) {
      setSubscriptions(prev => [savedSub, ...prev]);
    }
  };

  const handleRemoveSubscription = async (id: string) => {
    const success = await backendService.deleteSubscription(id);
    if (success) {
      setSubscriptions(prev => prev.filter(sub => sub.id !== id));
    }
  };

  const handleNavigateToAlerts = () => {
    setIsChatOpen(false);
    setActiveTab('alerts');
  };
  
  const handleResetToHome = () => {
    setActiveTab('home');
    setIsChatOpen(false);
    setIsMenuOpen(false);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'alerts': 
        return (
          <AlertsView 
            onAskDetails={handleAskDetails} 
            onFeedback={handleInsightFeedback}
            subscriptions={subscriptions} 
            onRemoveSubscription={handleRemoveSubscription}
            insights={insights}
          />
        );
      case 'profile': 
        return <ProfileView onOpenEmbed={() => setIsEmbedModalOpen(true)} onViewFeedback={() => setActiveTab('feedback')} />;
      case 'feedback':
        return <FeedbackView />;
      case 'skills':
        return <SkillsView />;
      case 'compliance':
        return <ComplianceView />;
      case 'data':
        return <DataCatalogView />;
      default: 
        return (
            <HomeView
                onOpenChat={() => handleOpenChat()}
                onPopulateChat={handlePopulateChat}
                onAskDetails={handleAskDetails}
                onFeedback={handleInsightFeedback}
                insights={insights}
            />
        );
    }
  };

  const handleNavigate = (view: string) => {
    setActiveTab(view);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-0 relative">
      
      <Sidebar isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} onNavigate={handleNavigate} activeTab={activeTab} />

      {/* Main Container */}
      <div className="md:ml-64 min-h-screen flex flex-col transition-all duration-300">

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200 px-4 py-3 flex items-center justify-between h-[65px]">
        <div className="flex items-center gap-3">
          <button 
            type="button"
            onClick={() => setIsMenuOpen(true)}
            className="p-2 -ml-2 text-slate-600 hover:bg-slate-100 active:bg-slate-200 rounded-lg md:hidden transition-colors"
            aria-label="打开菜单"
          >
            <Menu size={24} />
          </button>
          <button 
            onClick={handleResetToHome}
            className="text-lg font-bold bg-gradient-to-r from-blue-700 to-blue-500 bg-clip-text text-transparent hover:opacity-80 transition-opacity md:hidden"
          >
            智能问数 (演示版)
          </button>

          {/* Desktop Title / Breadcrumb Placeholder */}
          <h2 className="hidden md:block font-bold text-slate-700 text-lg">
             {activeTab === 'home' && '仪表盘'}
             {activeTab === 'data' && '数据资产'}
             {activeTab === 'alerts' && '通知消息'}
             {activeTab === 'skills' && '技能管理'}
             {activeTab === 'compliance' && '合规检查'}
             {activeTab === 'profile' && '个人中心'}
             {activeTab === 'feedback' && '反馈记录'}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <button 
            type="button"
            onClick={() => setActiveTab('alerts')}
            className={`p-2 rounded-full relative transition-colors ${activeTab === 'alerts' ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:bg-slate-100'}`}
            aria-label="查看通知"
          >
            <Bell size={20} />
            {(activeTab !== 'alerts' || subscriptions.length > 0) && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
            )}
          </button>
          <button 
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`w-8 h-8 rounded-full flex items-center justify-center border transition-transform active:scale-95 ${activeTab === 'profile' ? 'bg-blue-100 text-blue-600 border-blue-300' : 'bg-slate-200 text-slate-500 border-slate-300'}`}
            aria-label="查看个人资料"
          >
            <UserCircle size={20} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6">
        {renderContent()}
      </main>

      </div> {/* End Main Container */}

      {/* Floating Action Button for Chat */}
      {/* Updated: Removed md:hidden to show on Desktop as well, adjusted sizing for better visibility */}
      <button 
        type="button"
        onClick={() => handleOpenChat()}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-full shadow-lg shadow-blue-500/30 flex items-center justify-center text-white hover:scale-110 active:scale-95 transition-all z-40"
        aria-label="打开智能助手"
      >
        <MessageSquareText size={24} />
      </button>

      {/* Bottom Nav for Mobile */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-2 flex justify-between items-center z-30 md:hidden pb-safe">
        <button 
          type="button"
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center gap-1 p-2 transition-colors ${activeTab === 'home' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <LayoutDashboard size={24} />
          <span className="text-[10px] font-medium">首页</span>
        </button>
        <button 
          type="button"
          onClick={() => setActiveTab('alerts')}
          className={`flex flex-col items-center gap-1 p-2 transition-colors ${activeTab === 'alerts' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Bell size={24} />
          <span className="text-[10px] font-medium">通知</span>
        </button>
        <button 
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center gap-1 p-2 transition-colors ${activeTab === 'profile' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <UserCircle size={24} />
          <span className="text-[10px] font-medium">我的</span>
        </button>
      </nav>

      {/* Chat Widget Overlay */}
      {isChatOpen && (
        <ChatWidget 
          onClose={() => setIsChatOpen(false)} 
          startMessage={chatInitialMessage}
          initialInput={chatInitialInput}
          onSaveSubscription={handleSaveSubscription}
          onNavigateToAlerts={handleNavigateToAlerts}
        />
      )}

      <EmbedModal isOpen={isEmbedModalOpen} onClose={() => setIsEmbedModalOpen(false)} />
    </div>
  );
}

export default App;