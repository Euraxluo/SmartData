import React, { useState, useEffect } from 'react';
import { backendService, Skill } from '../services/backendService';
import { Trash2, Plus, BrainCircuit, X } from 'lucide-react';

export const SkillsView = () => {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillDesc, setNewSkillDesc] = useState('');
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

  const handleDeleteSkill = async (id: string) => {
    if (!confirm('确定要删除这个技能吗?')) return;
    const success = await backendService.deleteSkill(id);
    if (success) {
      setSkills(prev => prev.filter(s => s.id !== id));
    }
  };

  return (
    <div className="animate-fade-in pb-20">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-bold text-slate-800">技能管理</h2>
           <p className="text-slate-500 text-sm mt-1">扩展和管理 Agent 的能力库</p>
        </div>
        <button
            onClick={() => setIsAdding(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-blue-700 transition-colors"
        >
            <Plus size={18} /> 新建技能
        </button>
      </div>

      {isAdding && (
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

      {loading ? (
          <div className="text-center py-10 text-slate-400">加载中...</div>
      ) : (
          <div className="grid gap-4 md:grid-cols-2">
              {skills.length === 0 ? (
                  <div className="col-span-full text-center py-10 bg-white rounded-xl border border-dashed border-slate-300 text-slate-400">
                      暂无自定义技能，请点击右上角创建。
                  </div>
              ) : (
                  skills.map(skill => (
                      <div key={skill.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-blue-300 transition-colors group">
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
                                onClick={() => handleDeleteSkill(skill.id)}
                                className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1"
                                title="删除技能"
                              >
                                  <Trash2 size={16} />
                              </button>
                          </div>
                          <div className="mt-4 flex items-center gap-4 text-xs text-slate-400">
                              <span>步骤: {skill.steps ? skill.steps.length : 0}</span>
                              <span>创建于: {new Date(skill.created_at).toLocaleDateString()}</span>
                          </div>
                      </div>
                  ))
              )}
          </div>
      )}
    </div>
  );
};
