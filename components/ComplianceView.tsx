import React, { useState, useEffect } from 'react';
import { backendService, EunomiaCheckResponse, Policy } from '../services/backendService';
import { ShieldCheck, ShieldAlert, CheckCircle, XCircle, Settings, Plus, Trash2, List, FileText, Lock, User } from 'lucide-react';

export const ComplianceView = () => {
  const [activeTab, setActiveTab] = useState<'check' | 'policies'>('check');

  // Check State
  const [results, setResults] = useState<EunomiaCheckResponse[]>([]);
  const [checkLoading, setCheckLoading] = useState(false);

  // Policy State
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [policyLoading, setPolicyLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Form State
  const [newPolicyName, setNewPolicyName] = useState('');
  const [newPolicyRole, setNewPolicyRole] = useState('analyst');
  const [newPolicyClass, setNewPolicyClass] = useState('internal');
  const [newPolicyAction, setNewPolicyAction] = useState('read');

  useEffect(() => {
    if (activeTab === 'policies') {
      loadPolicies();
    }
  }, [activeTab]);

  const loadPolicies = async () => {
    setPolicyLoading(true);
    const data = await backendService.getPolicies();
    setPolicies(data);
    setPolicyLoading(false);
  };

  const runComplianceCheck = async () => {
    setCheckLoading(true);
    const data = await backendService.runComplianceCheck();
    setResults(data);
    setCheckLoading(false);
  };

  const handleCreatePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPolicyName.trim()) return;

    const res = await backendService.createSimplePolicy(newPolicyName, newPolicyRole, newPolicyClass, newPolicyAction);
    if (res) {
      setPolicies([...policies, res]);
      setIsCreating(false);
      setNewPolicyName('');
    } else {
      alert('Failed to create policy. Name might be duplicate or invalid.');
    }
  };

  const handleDeletePolicy = async (name: string) => {
    if (!confirm(`Are you sure you want to delete policy "${name}"?`)) return;
    const success = await backendService.deletePolicy(name);
    if (success) {
      setPolicies(policies.filter(p => p.name !== name));
    } else {
      alert('Failed to delete policy.');
    }
  };

  return (
    <div className="animate-fade-in pb-20">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-bold text-slate-800">合规性检查 (Eunomia)</h2>
           <p className="text-slate-500 text-sm mt-1">基于策略引擎的系统合规性审计</p>
        </div>

        {/* Tab Switcher */}
        <div className="bg-white border border-slate-200 rounded-lg p-1 flex gap-1">
            <button
                onClick={() => setActiveTab('check')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${activeTab === 'check' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:bg-slate-50'}`}
            >
                <ShieldCheck size={16} /> 审计
            </button>
            <button
                onClick={() => setActiveTab('policies')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${activeTab === 'policies' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:bg-slate-50'}`}
            >
                <Settings size={16} /> 策略管理
            </button>
        </div>
      </div>

      <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 mb-6 flex gap-3">
          <ShieldAlert className="text-indigo-600 shrink-0 mt-0.5" />
          <div>
              <h3 className="font-bold text-indigo-900 text-sm">Eunomia 策略引擎已连接</h3>
              <p className="text-xs text-indigo-700 mt-1">
                  {activeTab === 'check'
                    ? "当前已加载默认安全与合规策略集。点击下方按钮运行检查。"
                    : "管理员可以在此配置访问控制策略 (RBAC/ABAC)。"}
              </p>
          </div>
      </div>

      {activeTab === 'check' ? (
        /* --- Check View --- */
        <div className="space-y-4">
             <button
                onClick={runComplianceCheck}
                disabled={checkLoading}
                className="w-full bg-indigo-600 text-white px-4 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 transition-colors disabled:opacity-50 shadow-sm"
            >
                {checkLoading ? <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"/> : <ShieldCheck size={18} />}
                {checkLoading ? '正在审计系统...' : '运行全量合规检查'}
            </button>

            <div className="space-y-3">
                {results.length === 0 && !checkLoading && (
                    <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300 text-slate-400">
                        暂无审计结果
                    </div>
                )}

                {checkLoading && (
                    <div className="space-y-3">
                        {[1,2,3].map(i => (
                            <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse"></div>
                        ))}
                    </div>
                )}

                {results.map((res, idx) => (
                    <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            {res.status === 'pass' ? (
                                <div className="p-2 bg-green-50 text-green-600 rounded-full"><CheckCircle size={20}/></div>
                            ) : (
                                <div className="p-2 bg-red-50 text-red-600 rounded-full"><XCircle size={20}/></div>
                            )}
                            <div>
                                <h4 className="font-bold text-slate-800">{res.policy}</h4>
                                <p className="text-xs text-slate-500">{res.details}</p>
                            </div>
                        </div>
                        <span className={`text-xs font-bold px-2 py-1 rounded ${res.status === 'pass' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {res.status.toUpperCase()}
                        </span>
                    </div>
                ))}
            </div>
        </div>
      ) : (
        /* --- Policy Management View --- */
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="font-bold text-slate-700">现有策略库</h3>
                <button
                    onClick={() => setIsCreating(true)}
                    className="bg-white border border-indigo-200 text-indigo-600 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-indigo-50 transition-colors"
                >
                    <Plus size={16} /> 新建简易策略
                </button>
            </div>

            {/* Create Policy Form */}
            {isCreating && (
                <div className="bg-white p-4 rounded-xl border border-indigo-200 shadow-sm animate-fade-in-up">
                    <h4 className="font-bold text-slate-800 mb-4 text-sm">新建允许策略 (Allow Policy)</h4>
                    <form onSubmit={handleCreatePolicy} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 mb-1">策略名称 (ID)</label>
                            <input
                                type="text"
                                value={newPolicyName}
                                onChange={(e) => setNewPolicyName(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                placeholder="e.g., allow-analyst-reports"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 mb-1">角色 (Role)</label>
                                <select
                                    value={newPolicyRole}
                                    onChange={(e) => setNewPolicyRole(e.target.value)}
                                    className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                                >
                                    <option value="admin">Admin</option>
                                    <option value="analyst">Analyst</option>
                                    <option value="guest">Guest</option>
                                    <option value="manager">Manager</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 mb-1">资源密级</label>
                                <select
                                    value={newPolicyClass}
                                    onChange={(e) => setNewPolicyClass(e.target.value)}
                                    className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                                >
                                    <option value="public">Public</option>
                                    <option value="internal">Internal</option>
                                    <option value="confidential">Confidential</option>
                                    <option value="pii">PII</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 mb-1">动作</label>
                                <select
                                    value={newPolicyAction}
                                    onChange={(e) => setNewPolicyAction(e.target.value)}
                                    className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                                >
                                    <option value="read">Read</option>
                                    <option value="write">Write</option>
                                    <option value="delete">Delete</option>
                                    <option value="update">Update</option>
                                </select>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setIsCreating(false)}
                                className="px-3 py-1.5 text-slate-600 text-sm hover:bg-slate-100 rounded-lg"
                            >
                                取消
                            </button>
                            <button
                                type="submit"
                                className="px-3 py-1.5 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700"
                            >
                                创建
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Policy List */}
            {policyLoading ? (
                 <div className="space-y-3">
                    {[1,2,3].map(i => <div key={i} className="h-20 bg-slate-100 rounded-xl animate-pulse"></div>)}
                </div>
            ) : (
                <div className="space-y-3">
                    {policies.length === 0 ? (
                        <div className="text-center py-10 text-slate-400 text-sm">暂无策略，请新建。</div>
                    ) : (
                        policies.map((policy) => (
                            <div key={policy.name} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex justify-between items-start">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <Lock size={16} className="text-indigo-500"/>
                                        <h4 className="font-bold text-slate-800">{policy.name}</h4>
                                        <span className="text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">{policy.default_effect}</span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-2 line-clamp-2">
                                        {policy.description || "无描述"}
                                    </p>
                                    <div className="mt-3 flex gap-2">
                                         <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-1 rounded flex items-center gap-1">
                                            <List size={10} /> {policy.rules ? policy.rules.length : 0} 规则
                                         </span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleDeletePolicy(policy.name)}
                                    className="text-slate-300 hover:text-red-500 p-2 transition-colors"
                                    title="删除策略"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
      )}
    </div>
  );
};
