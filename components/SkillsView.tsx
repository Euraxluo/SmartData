import React, { useState, useEffect } from 'react';
import { backendService, Skill } from '../services/backendService';
import { PlanningStep } from '../types';
import { Trash2, Plus, BrainCircuit, X, Edit, Save, ArrowRight } from 'lucide-react';

export const SkillsView = () => {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillDesc, setNewSkillDesc] = useState('');

  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [editSteps, setEditSteps] = useState<PlanningStep[]>([]);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSkills();
  }, []);

  const loadSkills = async () => {
    setLoading(true);
    const data = await backendService.getSkills();
    setSkills(data);
    setLoading(false);
  };

  const handleCreateSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;

    const created = await backendService.createSkill(newSkillName, newSkillDesc);
    if (created) {
      setSkills(prev => [created, ...prev]);
      setIsAdding(false);
      setNewSkillName('');
      setNewSkillDesc('');
    }
  };

  const handleDeleteSkill = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('确定要删除这个技能吗?')) return;
    const success = await backendService.deleteSkill(id);
    if (success) {
      setSkills(prev => prev.filter(s => s.id !== id));
      if (editingSkill?.id === id) setEditingSkill(null);
    }
  };

  const handleEditSkill = (skill: Skill) => {
      setEditingSkill(skill);
      setEditName(skill.name);
      setEditDesc(skill.description);
      setEditSteps(skill.steps || []);
      setIsAdding(false);
  };

  const handleSaveSteps = async () => {
      if (!editingSkill) return;
      const success = await backendService.updateSkill(editingSkill.id, editName, editDesc, editSteps);
      if (success) {
          // Update local state
          setSkills(prev => prev.map(s => s.id === editingSkill.id ? { ...s, name: editName, description: editDesc, steps: editSteps } : s));
          setEditingSkill(null); // Close edit mode or keep open? Close for now.
      } else {
          alert('保存失败');
      }
  };

  const handleAddStep = () => {
      const newStep: PlanningStep = {
          id: Date.now(), // temporary ID
          title: '新步骤',
          status: 'pending'
      };
      setEditSteps([...editSteps, newStep]);
  };

  const handleStepChange = (idx: number, field: keyof PlanningStep, value: string) => {
      const newSteps = [...editSteps];
      newSteps[idx] = { ...newSteps[idx], [field]: value };
      setEditSteps(newSteps);
  };

  const handleDeleteStep = (idx: number) => {
      const newSteps = [...editSteps];
      newSteps.splice(idx, 1);
      setEditSteps(newSteps);
  };

  return (
    <div className="animate-fade-in pb-20">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-bold text-slate-800">技能管理</h2>
           <p className="text-slate-500 text-sm mt-1">扩展和管理 Agent 的能力库</p>
        </div>
        {!editingSkill && (
            <button
                onClick={() => setIsAdding(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-blue-700 transition-colors"
            >
                <Plus size={18} /> 新建技能
            </button>
        )}
      </div>

      {/* Editing Mode (Full Width Overlay or Inline) */}
      {editingSkill && (
          <div className="mb-6 bg-white p-6 rounded-xl border border-blue-200 shadow-lg animate-fade-in-up">
              <div className="flex justify-between items-start mb-6 gap-4">
                  <div className="flex-1 space-y-3">
                     <div className="flex items-center gap-2 mb-2 text-blue-600 font-bold text-sm">
                        <Edit size={18} /> 编辑技能信息
                     </div>
                     <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1">技能名称</label>
                        <input
                            value={editName}
                            onChange={e => setEditName(e.target.value)}
                            className="w-full font-bold text-slate-800 text-lg border-b border-blue-200 focus:outline-none focus:border-blue-500 py-1 bg-transparent"
                        />
                     </div>
                     <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1">描述</label>
                        <input
                            value={editDesc}
                            onChange={e => setEditDesc(e.target.value)}
                            className="w-full text-slate-600 text-sm border-b border-slate-200 focus:outline-none focus:border-blue-500 py-1 bg-transparent"
                        />
                     </div>
                  </div>
                  <button onClick={() => setEditingSkill(null)} className="text-slate-400 hover:text-slate-600"><X size={24}/></button>
              </div>

              <div className="space-y-4 mb-6">
                  <h4 className="font-bold text-slate-700 text-sm uppercase tracking-wide">执行步骤 (Plan Steps)</h4>
                  {editSteps.length === 0 ? (
                      <div className="text-center py-4 bg-slate-50 rounded-lg border border-dashed border-slate-300 text-slate-400 text-sm">
                          暂无步骤，请添加。
                      </div>
                  ) : (
                      editSteps.map((step, idx) => (
                          <div key={idx} className="flex items-start gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                              <span className="bg-slate-200 text-slate-600 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                                  {idx + 1}
                              </span>
                              <div className="flex-1 space-y-2">
                                  <input
                                    type="text"
                                    value={step.title}
                                    onChange={(e) => handleStepChange(idx, 'title', e.target.value)}
                                    className="w-full bg-transparent border-b border-slate-300 focus:border-blue-500 focus:outline-none text-sm font-medium text-slate-800 pb-1"
                                    placeholder="步骤标题"
                                  />
                                  <input
                                    type="text"
                                    value={step.description || ''}
                                    onChange={(e) => handleStepChange(idx, 'description', e.target.value)}
                                    className="w-full bg-transparent border-b border-slate-200 focus:border-blue-500 focus:outline-none text-xs text-slate-500 pb-1"
                                    placeholder="步骤描述 (选填)"
                                  />
                              </div>
                              <button onClick={() => handleDeleteStep(idx)} className="text-slate-300 hover:text-red-500 p-1"><Trash2 size={16}/></button>
                          </div>
                      ))
                  )}
                  <button
                    onClick={handleAddStep}
                    className="w-full py-2 border border-dashed border-blue-300 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-50 transition-colors flex items-center justify-center gap-2"
                  >
                      <Plus size={16} /> 添加步骤
                  </button>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <button onClick={() => setEditingSkill(null)} className="px-4 py-2 text-slate-600 text-sm hover:bg-slate-100 rounded-lg">取消</button>
                  <button onClick={handleSaveSteps} className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 flex items-center gap-2">
                      <Save size={16} /> 保存变更
                  </button>
              </div>
          </div>
      )}

      {/* Creation Mode */}
      {isAdding && !editingSkill && (
          <div className="mb-6 bg-white p-4 rounded-xl border border-blue-200 shadow-sm animate-fade-in-up">
              <div className="flex justify-between items-start mb-4">
                  <h3 className="font-bold text-slate-700">添加新技能</h3>
                  <button onClick={() => setIsAdding(false)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
              </div>
              <form onSubmit={handleCreateSkill} className="space-y-4">
                  <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">技能名称</label>
                      <input
                        type="text"
                        value={newSkillName}
                        onChange={e => setNewSkillName(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500"
                        placeholder="例如：查询天气, 生成报表..."
                        autoFocus
                      />
                  </div>
                  <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">描述</label>
                      <textarea
                        value={newSkillDesc}
                        onChange={e => setNewSkillDesc(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500 h-20 resize-none"
                        placeholder="描述该技能的用途和触发条件..."
                      />
                  </div>
                  <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setIsAdding(false)} className="px-3 py-1.5 text-slate-600 text-sm hover:bg-slate-100 rounded-lg">取消</button>
                      <button type="submit" className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700">保存</button>
                  </div>
              </form>
          </div>
      )}

      {/* List */}
      {loading ? (
          <div className="text-center py-10 text-slate-400">加载中...</div>
      ) : (
          <div className={`grid gap-4 md:grid-cols-2 ${editingSkill ? 'opacity-50 pointer-events-none' : ''}`}>
              {skills.length === 0 ? (
                  <div className="col-span-full text-center py-10 bg-white rounded-xl border border-dashed border-slate-300 text-slate-400">
                      暂无自定义技能，请点击右上角创建。
                  </div>
              ) : (
                  skills.map(skill => (
                      <div
                        key={skill.id}
                        onClick={() => handleEditSkill(skill)}
                        className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-blue-300 transition-all group cursor-pointer active:scale-99"
                      >
                          <div className="flex justify-between items-start">
                              <div className="flex gap-3">
                                  <div className="p-2 bg-purple-50 text-purple-600 rounded-lg h-fit">
                                      <BrainCircuit size={20} />
                                  </div>
                                  <div>
                                      <h3 className="font-bold text-slate-800">{skill.name}</h3>
                                      <p className="text-sm text-slate-500 mt-1 line-clamp-2">{skill.description || "无描述"}</p>
                                  </div>
                              </div>
                              <button
                                onClick={(e) => handleDeleteSkill(skill.id, e)}
                                className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1"
                                title="删除技能"
                              >
                                  <Trash2 size={16} />
                              </button>
                          </div>
                          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                              <div className="flex items-center gap-4">
                                <span>步骤: {skill.steps ? skill.steps.length : 0}</span>
                                <span>{new Date(skill.created_at).toLocaleDateString()}</span>
                              </div>
                              <div className="flex items-center gap-1 text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity font-medium">
                                  详情 <ArrowRight size={12}/>
                              </div>
                          </div>
                      </div>
                  ))
              )}
          </div>
      )}
    </div>
  );
};
