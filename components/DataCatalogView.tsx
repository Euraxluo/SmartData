import React, { useState, useEffect } from 'react';
import { backendService } from '../services/backendService';
import { TableInfo } from '../types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Database, Search, FileText, CheckCircle, Sparkles, Edit, Save, X, Loader2, Table as TableIcon, LayoutList, Hash, ChevronLeft } from 'lucide-react';

export const DataCatalogView = () => {
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [loadingTables, setLoadingTables] = useState(false);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);

  // Tabs
  const [activeTab, setActiveTab] = useState<'metadata' | 'preview'>('metadata');

  // Metadata State
  const [markdown, setMarkdown] = useState<string>('');
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Sample Data State
  const [sampleData, setSampleData] = useState<any[]>([]);
  const [loadingSample, setLoadingSample] = useState(false);

  // Search
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadTables();
  }, []);

  useEffect(() => {
    if (selectedTable) {
        if (activeTab === 'metadata') {
            loadMetadata(selectedTable);
        } else {
            loadSample(selectedTable);
        }
    } else {
        setMarkdown('');
        setSampleData([]);
    }
  }, [selectedTable, activeTab]);

  const loadTables = async () => {
    setLoadingTables(true);
    const data = await backendService.getTables();
    setTables(data);
    setLoadingTables(false);
  };

  const loadMetadata = async (tableName: string) => {
      setLoadingMeta(true);
      setIsEditing(false);
      const content = await backendService.getTableMetadata(tableName);
      setMarkdown(content);
      setLoadingMeta(false);
  };

  const loadSample = async (tableName: string) => {
      setLoadingSample(true);
      const data = await backendService.getTableSample(tableName);
      setSampleData(data);
      setLoadingSample(false);
  };

  const handleGenerate = async () => {
      if (!selectedTable) return;
      if (!confirm('这将会调用 AI 生成新的描述，可能覆盖现有内容。确定吗？')) return;

      setGenerating(true);
      const content = await backendService.generateTableMetadata(selectedTable);
      setMarkdown(content);
      setGenerating(false);
  };

  const handleSave = async () => {
      if (!selectedTable) return;
      setSaving(true);
      const success = await backendService.saveTableMetadata(selectedTable, editContent);
      if (success) {
          setMarkdown(editContent);
          setIsEditing(false);
          loadTables(); // Refresh list for metadata status
      } else {
          alert('保存失败');
      }
      setSaving(false);
  };

  const startEditing = () => {
      setEditContent(markdown);
      setIsEditing(true);
  };

  const filteredTables = tables.filter(t => t.name.toLowerCase().includes(searchTerm.toLowerCase()));

  // Helper to get columns from sample data
  const getColumns = (data: any[]) => {
      if (data.length === 0) return [];
      return Object.keys(data[0]);
  };

  return (
    <div className="animate-fade-in flex flex-col md:flex-row h-[calc(100vh-140px)] gap-6 relative">
       {/* Sidebar: Table List */}
       <div className={`w-full md:w-1/3 md:min-w-[250px] bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden transition-all duration-300 absolute md:relative inset-0 z-10 ${selectedTable ? 'translate-x-[-100%] md:translate-x-0 opacity-0 md:opacity-100 pointer-events-none md:pointer-events-auto' : 'translate-x-0 opacity-100'}`}>
            <div className="p-4 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-3">
                    <Database size={18} className="text-blue-600"/> 数据表资产
                </h3>
                <div className="relative">
                    <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                    <input
                        type="text"
                        placeholder="搜索表名..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {loadingTables ? (
                    <div className="text-center py-8 text-slate-400 text-sm">加载中...</div>
                ) : filteredTables.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-sm">未找到数据表</div>
                ) : (
                    filteredTables.map(table => (
                        <button
                            key={table.name}
                            onClick={() => setSelectedTable(table.name)}
                            className={`w-full text-left px-3 py-3 rounded-lg flex items-start justify-between group transition-colors ${selectedTable === table.name ? 'bg-blue-50 border-blue-100 ring-1 ring-blue-100' : 'text-slate-600 hover:bg-slate-50 border border-transparent'}`}
                        >
                            <div className="overflow-hidden">
                                <span className={`block font-medium truncate ${selectedTable === table.name ? 'text-blue-700' : 'text-slate-700'}`}>{table.name}</span>
                                <div className="flex gap-2 mt-1">
                                    <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 flex items-center gap-1">
                                        <LayoutList size={10} /> {table.row_count || 0} 行
                                    </span>
                                    <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 flex items-center gap-1">
                                        <Hash size={10} /> {table.column_count || 0} 列
                                    </span>
                                </div>
                            </div>
                            {table.has_metadata && <CheckCircle size={14} className="text-green-500 shrink-0 mt-1" title="已认证" />}
                        </button>
                    ))
                )}
            </div>
       </div>

       {/* Main Content */}
       <div className={`flex-1 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden absolute md:relative inset-0 z-20 transition-all duration-300 transform ${selectedTable ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}`}>
            {selectedTable ? (
                <>
                    {/* Header */}
                    <div className="px-4 md:px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                        <div className="flex items-center gap-3">
                             {/* Mobile Back Button */}
                             <button
                                onClick={() => setSelectedTable(null)}
                                className="md:hidden p-1.5 -ml-2 text-slate-500 hover:bg-slate-200 rounded-full"
                             >
                                <ChevronLeft size={24} />
                             </button>

                             <div className="w-10 h-10 rounded-lg bg-blue-100 hidden md:flex items-center justify-center text-blue-600 font-bold">
                                 T
                             </div>
                             <div>
                                 <h2 className="font-bold text-slate-800 text-lg">{selectedTable}</h2>
                                 <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                                    <span>数据表</span>
                                    <span className="hidden md:inline">•</span>
                                    <span className="hidden md:inline">Oracle DB (Mock)</span>
                                 </div>
                             </div>
                        </div>
                        <div className="flex gap-2">
                            {activeTab === 'metadata' && (
                                isEditing ? (
                                    <>
                                        <button
                                            onClick={() => setIsEditing(false)}
                                            className="px-3 py-1.5 text-slate-600 text-sm hover:bg-slate-100 rounded-lg flex items-center gap-1"
                                            disabled={saving}
                                        >
                                            <X size={16} /> <span className="hidden md:inline">取消</span>
                                        </button>
                                        <button
                                            onClick={handleSave}
                                            className="px-3 py-1.5 bg-blue-600 text-white text-sm hover:bg-blue-700 rounded-lg flex items-center gap-1 disabled:opacity-70"
                                            disabled={saving}
                                        >
                                            {saving ? <Loader2 size={16} className="animate-spin"/> : <Save size={16} />}
                                            <span className="hidden md:inline">保存</span>
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button
                                            onClick={handleGenerate}
                                            className="px-3 py-1.5 bg-white border border-indigo-200 text-indigo-600 text-sm hover:bg-indigo-50 rounded-lg flex items-center gap-1 shadow-sm transition-colors disabled:opacity-50"
                                            disabled={generating}
                                        >
                                            {generating ? <Loader2 size={16} className="animate-spin"/> : <Sparkles size={16} />}
                                            {generating ? <span className="hidden md:inline">AI生成中...</span> : <span className="hidden md:inline">智能生成</span>}
                                        </button>
                                        <button
                                            onClick={startEditing}
                                            className="px-3 py-1.5 bg-white border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 rounded-lg flex items-center gap-1 shadow-sm transition-colors"
                                        >
                                            <Edit size={16} /> <span className="hidden md:inline">编辑</span>
                                        </button>
                                    </>
                                )
                            )}
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="flex border-b border-slate-200 px-6">
                        <button
                            onClick={() => setActiveTab('metadata')}
                            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'metadata' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                        >
                            业务元数据
                        </button>
                        <button
                            onClick={() => setActiveTab('preview')}
                            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'preview' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                        >
                            数据预览
                        </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-4 md:p-6 relative">
                        {/* Metadata Tab */}
                        {activeTab === 'metadata' && (
                            <>
                                {loadingMeta ? (
                                    <div className="absolute inset-0 flex items-center justify-center text-slate-400 bg-white/80 z-10">
                                        <Loader2 className="animate-spin mr-2" /> 加载文档...
                                    </div>
                                ) : isEditing ? (
                                    <textarea
                                        className="w-full h-full p-4 text-sm font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-none"
                                        value={editContent}
                                        onChange={(e) => setEditContent(e.target.value)}
                                        placeholder="# 请输入 Markdown 文档..."
                                    />
                                ) : markdown ? (
                                    <div className="prose prose-sm prose-slate max-w-none">
                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                            {markdown}
                                        </ReactMarkdown>
                                    </div>
                                ) : (
                                    <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-4">
                                        <FileText size={48} className="text-slate-200" />
                                        <div className="text-center">
                                            <p className="font-medium">暂无元数据文档</p>
                                            <p className="text-xs mt-1">点击右上角“智能生成”让 AI 自动分析，或者点击“编辑”手动撰写。</p>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}

                        {/* Preview Tab */}
                        {activeTab === 'preview' && (
                            <div className="h-full flex flex-col">
                                {loadingSample ? (
                                     <div className="absolute inset-0 flex items-center justify-center text-slate-400 bg-white/80 z-10">
                                        <Loader2 className="animate-spin mr-2" /> 加载数据...
                                    </div>
                                ) : sampleData.length > 0 ? (
                                    <div className="flex-1 overflow-auto border border-slate-200 rounded-lg">
                                        <table className="w-full text-sm text-left text-slate-600">
                                            <thead className="text-xs text-slate-700 uppercase bg-slate-50 sticky top-0">
                                                <tr>
                                                    {getColumns(sampleData).map(col => (
                                                        <th key={col} className="px-6 py-3 border-b border-slate-200 font-bold whitespace-nowrap">
                                                            {col}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {sampleData.map((row, idx) => (
                                                    <tr key={idx} className="bg-white border-b hover:bg-slate-50 transition-colors">
                                                        {getColumns(sampleData).map(col => (
                                                            <td key={`${idx}-${col}`} className="px-6 py-4 whitespace-nowrap">
                                                                {row[col]?.toString() || '-'}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-4">
                                        <TableIcon size={48} className="text-slate-200" />
                                        <p>暂无预览数据</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </>
            ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-4 hidden md:flex">
                    <Database size={64} className="opacity-20" />
                    <p>请在左侧选择一个数据表以查看详情</p>
                </div>
            )}
       </div>
    </div>
  );
};
