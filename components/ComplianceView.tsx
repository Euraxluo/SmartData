import React, { useState, useEffect } from 'react';
import { backendService, EunomiaCheckResponse, Policy, CheckRequest, CheckResponse, Entity } from '../services/backendService';
import { ShieldCheck, ShieldAlert, CheckCircle, XCircle, Settings, Plus, Trash2, List, FileText, Lock, User, Play, AlertTriangle, Users, Database, Key } from 'lucide-react';

export const ComplianceView = () => {
  const [activeTab, setActiveTab] = useState<'check' | 'simulator' | 'policies' | 'entities'>('check');

  // Check (Audit) State
  const [results, setResults] = useState<EunomiaCheckResponse[]>([]);
  const [checkLoading, setCheckLoading] = useState(false);

  // Simulator State
  const [simPrincipalUri, setSimPrincipalUri] = useState('');
  const [simPrincipalAttrs, setSimPrincipalAttrs] = useState('role=analyst');
  const [simResourceUri, setSimResourceUri] = useState('');
  const [simResourceAttrs, setSimResourceAttrs] = useState('classification=internal');
  const [simAction, setSimAction] = useState('read');
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<CheckResponse | null>(null);

  // Policy State
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [policyLoading, setPolicyLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Policy Form State
  const [newPolicyName, setNewPolicyName] = useState('');
  const [newPolicyRole, setNewPolicyRole] = useState('analyst');
  const [newPolicyClass, setNewPolicyClass] = useState('internal');
  const [newPolicyAction, setNewPolicyAction] = useState('read');

  // Entity State
  const [entities, setEntities] = useState<Entity[]>([]);
  const [entityLoading, setEntityLoading] = useState(false);
  const [isCreatingEntity, setIsCreatingEntity] = useState(false);
  const [newEntityUri, setNewEntityUri] = useState('');
  const [newEntityType, setNewEntityType] = useState('principal');
  const [newAttributes, setNewAttributes] = useState<{key: string, value: string}[]>([{key: '', value: ''}]);


  useEffect(() => {
    if (activeTab === 'policies') loadPolicies();
    if (activeTab === 'entities') loadEntities();
  }, [activeTab]);

  const loadPolicies = async () => {
    setPolicyLoading(true);
    const data = await backendService.getPolicies();
    setPolicies(data);
    setPolicyLoading(false);
  };

  const loadEntities = async () => {
    setEntityLoading(true);
    const data = await backendService.getEntities();
    setEntities(data);
    setEntityLoading(false);
  };

  const runComplianceCheck = async () => {
    setCheckLoading(true);
    const data = await backendService.runComplianceCheck();
    setResults(data);
    setCheckLoading(false);
  };

  const parseAttrs = (text: string) => {
    const res: Record<string, any> = {};
    text.split('\n').forEach(line => {
      const parts = line.split('=');
      if (parts.length >= 2) {
        const k = parts[0].trim();
        const v = parts.slice(1).join('=').trim();
        if (k) res[k] = v;
      }
    });
    return res;
  };

  const runSimulation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimLoading(true);
    setSimResult(null);

    const request: CheckRequest = {
        principal: {
            type: 'principal',
            uri: simPrincipalUri || undefined,
            attributes: parseAttrs(simPrincipalAttrs)
        },
        resource: {
            type: 'resource',
            uri: simResourceUri || undefined,
            attributes: parseAttrs(simResourceAttrs)
        },
        action: simAction
    };

    const result = await backendService.runSingleComplianceCheck(request);
    setSimResult(result);
    setSimLoading(false);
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

  // Entity Handlers

  const handleAddAttribute = () => {
      setNewAttributes([...newAttributes, {key: '', value: ''}]);
  };

  const handleRemoveAttribute = (idx: number) => {
      const list = [...newAttributes];
      list.splice(idx, 1);
      setNewAttributes(list);
  };

  const handleAttributeChange = (idx: number, field: 'key' | 'value', val: string) => {
      setNewAttributes(newAttributes.map((attr, i) =>
          i === idx ? { ...attr, [field]: val } : attr
      ));
  };

  const handleCreateEntity = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newEntityUri.trim()) return;

      const attrs = newAttributes.filter(a => a.key.trim() !== '');

      const res = await backendService.createEntity(newEntityUri, newEntityType, attrs);
      if (res) {
          setEntities([res, ...entities]);
          setIsCreatingEntity(false);
          setNewEntityUri('');
          setNewAttributes([{key: '', value: ''}]);
      } else {
          alert('Failed to create entity.');
      }
  };

  const handleDeleteEntity = async (uri: string) => {
      if (!confirm(`Are you sure you want to delete entity "${uri}"?`)) return;
      const success = await backendService.deleteEntity(uri);
      if (success) {
          setEntities(entities.filter(e => e.uri !== uri));
      } else {
          alert('Failed to delete entity.');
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
        <div className="bg-white border border-slate-200 rounded-lg p-1 flex gap-1 overflow-x-auto">
            <button
                onClick={() => setActiveTab('check')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'check' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:bg-slate-50'}`}
            >
                <ShieldCheck size={16} /> 审计
            </button>
            <button
                onClick={() => setActiveTab('simulator')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'simulator' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:bg-slate-50'}`}
            >
                <Play size={16} /> 模拟测试
            </button>
            <button
                onClick={() => setActiveTab('policies')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'policies' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:bg-slate-50'}`}
            >
                <Settings size={16} /> 策略管理
            </button>
            <button
                onClick={() => setActiveTab('entities')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'entities' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:bg-slate-50'}`}
            >
                <Users size={16} /> 实体管理
            </button>
        </div>
      </div>

      <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 mb-6 flex gap-3">
          <ShieldAlert className="text-indigo-600 shrink-0 mt-0.5" />
          <div>
              <h3 className="font-bold text-indigo-900 text-sm">Eunomia 策略引擎已连接</h3>
              <p className="text-xs text-indigo-700 mt-1">
                  {activeTab === 'check' && "当前已加载默认安全与合规策略集。点击下方按钮运行检查。"}
                  {activeTab === 'simulator' && "自定义主体、资源与操作，测试策略执行结果。"}
                  {activeTab === 'policies' && "管理员可以在此配置访问控制策略 (RBAC/ABAC)。"}
                  {activeTab === 'entities' && "管理注册表中的实体（主体与资源）及其属性。"}
              </p>
          </div>
      </div>

      {activeTab === 'check' && (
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
      )}

      {activeTab === 'simulator' && (
          <div className="grid md:grid-cols-2 gap-6 items-start">
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                      <Settings size={18} className="text-slate-400"/> 测试场景配置
                  </h3>
                  <form onSubmit={runSimulation} className="space-y-4">
                      {/* Principal Section */}
                      <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-500 uppercase">Principal (访问主体)</label>
                          <input
                            type="text"
                            placeholder="URI (Optional, e.g. user:123)"
                            value={simPrincipalUri}
                            onChange={e => setSimPrincipalUri(e.target.value)}
                            className="w-full text-sm p-2 border border-slate-300 rounded-lg"
                          />
                          <textarea
                            placeholder="Attributes (key=value, one per line)&#10;role=admin&#10;dept=sales"
                            value={simPrincipalAttrs}
                            onChange={e => setSimPrincipalAttrs(e.target.value)}
                            className="w-full text-sm p-2 border border-slate-300 rounded-lg h-20 font-mono"
                          />
                      </div>

                      {/* Resource Section */}
                      <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-500 uppercase">Resource (资源)</label>
                          <input
                            type="text"
                            placeholder="URI (Optional, e.g. doc:456)"
                            value={simResourceUri}
                            onChange={e => setSimResourceUri(e.target.value)}
                            className="w-full text-sm p-2 border border-slate-300 rounded-lg"
                          />
                          <textarea
                            placeholder="Attributes (key=value, one per line)&#10;classification=secret"
                            value={simResourceAttrs}
                            onChange={e => setSimResourceAttrs(e.target.value)}
                            className="w-full text-sm p-2 border border-slate-300 rounded-lg h-20 font-mono"
                          />
                      </div>

                      {/* Action Section */}
                      <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-500 uppercase">Action (操作)</label>
                          <input
                            type="text"
                            placeholder="Action (e.g. read, write, delete)"
                            value={simAction}
                            onChange={e => setSimAction(e.target.value)}
                            className="w-full text-sm p-2 border border-slate-300 rounded-lg font-bold text-indigo-600"
                            required
                          />
                      </div>

                      <button
                        type="submit"
                        disabled={simLoading}
                        className="w-full bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 transition-colors disabled:opacity-50 mt-2"
                      >
                         {simLoading ? <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"/> : <Play size={18} />}
                         开始测试
                      </button>
                  </form>
              </div>

              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm min-h-[300px] flex flex-col">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                      <ShieldCheck size={18} className="text-slate-400"/> 判定结果
                  </h3>

                  {simLoading ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                          <div className="animate-spin rounded-full h-8 w-8 border-4 border-indigo-200 border-t-indigo-600 mb-4"></div>
                          <p>策略引擎计算中...</p>
                      </div>
                  ) : simResult ? (
                      <div className={`flex-1 flex flex-col items-center justify-center text-center p-6 rounded-xl border-2 border-dashed ${simResult.allowed ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                          {simResult.allowed ? (
                              <CheckCircle size={64} className="text-green-500 mb-4" />
                          ) : (
                              <XCircle size={64} className="text-red-500 mb-4" />
                          )}
                          <h2 className={`text-3xl font-bold mb-2 ${simResult.allowed ? 'text-green-700' : 'text-red-700'}`}>
                              {simResult.allowed ? 'ALLOWED' : 'DENIED'}
                          </h2>
                          <p className="text-slate-600 max-w-xs mx-auto">
                              {simResult.reason || (simResult.allowed ? "Access granted by policy." : "Access denied by policy.")}
                          </p>
                      </div>
                  ) : (
                      <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
                          <Settings size={48} className="mb-4 opacity-20" />
                          <p>请在左侧配置场景并点击“开始测试”</p>
                      </div>
                  )}
              </div>
          </div>
      )}

      {activeTab === 'policies' && (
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

      {activeTab === 'entities' && (
        /* --- Entity Management View --- */
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="font-bold text-slate-700">注册表实体</h3>
                <button
                    onClick={() => setIsCreatingEntity(true)}
                    className="bg-white border border-indigo-200 text-indigo-600 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-indigo-50 transition-colors"
                >
                    <Plus size={16} /> 注册新实体
                </button>
            </div>

            {/* Create Entity Form */}
            {isCreatingEntity && (
                <div className="bg-white p-4 rounded-xl border border-indigo-200 shadow-sm animate-fade-in-up">
                    <h4 className="font-bold text-slate-800 mb-4 text-sm">注册新实体 (Principal / Resource)</h4>
                    <form onSubmit={handleCreateEntity} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 mb-1">URI (Unique Identifier)</label>
                                <input
                                    type="text"
                                    value={newEntityUri}
                                    onChange={(e) => setNewEntityUri(e.target.value)}
                                    className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                    placeholder="e.g., user:alice, doc:report-q1"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 mb-1">类型 (Type)</label>
                                <select
                                    value={newEntityType}
                                    onChange={(e) => setNewEntityType(e.target.value)}
                                    className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                                >
                                    <option value="principal">Principal (主体)</option>
                                    <option value="resource">Resource (资源)</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-500 mb-1">属性 (Attributes)</label>
                            <div className="space-y-2">
                                {newAttributes.map((attr, idx) => (
                                    <div key={idx} className="flex gap-2">
                                        <input
                                            type="text"
                                            value={attr.key}
                                            onChange={(e) => handleAttributeChange(idx, 'key', e.target.value)}
                                            placeholder="Key (e.g., role)"
                                            className="flex-1 border border-slate-300 rounded-lg p-2 text-sm"
                                        />
                                        <input
                                            type="text"
                                            value={attr.value}
                                            onChange={(e) => handleAttributeChange(idx, 'value', e.target.value)}
                                            placeholder="Value (e.g., admin)"
                                            className="flex-1 border border-slate-300 rounded-lg p-2 text-sm"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveAttribute(idx)}
                                            className="text-slate-400 hover:text-red-500 p-2"
                                            disabled={newAttributes.length === 1}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))}
                                <button
                                    type="button"
                                    onClick={handleAddAttribute}
                                    className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium px-1"
                                >
                                    <Plus size={14} /> 添加属性
                                </button>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 mt-2">
                            <button
                                type="button"
                                onClick={() => setIsCreatingEntity(false)}
                                className="px-3 py-1.5 text-slate-600 text-sm hover:bg-slate-100 rounded-lg"
                            >
                                取消
                            </button>
                            <button
                                type="submit"
                                className="px-3 py-1.5 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700"
                            >
                                注册
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Entity List */}
            {entityLoading ? (
                 <div className="space-y-3">
                    {[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse"></div>)}
                </div>
            ) : (
                <div className="space-y-3">
                    {entities.length === 0 ? (
                        <div className="text-center py-10 text-slate-400 text-sm">暂无注册实体。</div>
                    ) : (
                        entities.map((entity) => (
                            <div key={entity.uri} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex justify-between items-start group">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        {entity.type === 'principal' ? <User size={16} className="text-blue-500"/> : <Database size={16} className="text-orange-500"/>}
                                        <h4 className="font-bold text-slate-800">{entity.uri}</h4>
                                        <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase font-bold ${entity.type === 'principal' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                                            {entity.type}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {entity.attributes.map((attr, idx) => (
                                            <span key={idx} className="text-xs bg-slate-50 text-slate-600 px-2 py-1 rounded border border-slate-100 flex items-center gap-1">
                                                <Key size={10} className="text-slate-400"/>
                                                <span className="font-medium">{attr.key}:</span> {String(attr.value)}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleDeleteEntity(entity.uri)}
                                    className="text-slate-300 hover:text-red-500 p-2 transition-colors opacity-0 group-hover:opacity-100"
                                    title="删除实体"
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
