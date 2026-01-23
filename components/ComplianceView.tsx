import React, { useState } from 'react';
import { backendService, EunomiaCheckResponse } from '../services/backendService';
import { ShieldCheck, ShieldAlert, CheckCircle, XCircle } from 'lucide-react';

export const ComplianceView = () => {
  const [results, setResults] = useState<EunomiaCheckResponse[]>([]);
  const [loading, setLoading] = useState(false);

  const runComplianceCheck = async () => {
    setLoading(true);
    const data = await backendService.runComplianceCheck();
    setResults(data);
    setLoading(false);
  };

  return (
    <div className="animate-fade-in pb-20">
      <div className="flex items-center justify-between mb-6">
        <div>
           <h2 className="text-2xl font-bold text-slate-800">合规性检查 (Eunomia)</h2>
           <p className="text-slate-500 text-sm mt-1">基于策略引擎的系统合规性审计</p>
        </div>
        <button
            onClick={runComplianceCheck}
            disabled={loading}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-indigo-700 transition-colors disabled:opacity-50"
        >
            <ShieldCheck size={18} /> {loading ? '检查中...' : '运行合规检查'}
        </button>
      </div>

      <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 mb-6 flex gap-3">
          <ShieldAlert className="text-indigo-600 shrink-0 mt-0.5" />
          <div>
              <h3 className="font-bold text-indigo-900 text-sm">Eunomia 策略引擎已连接</h3>
              <p className="text-xs text-indigo-700 mt-1">
                  当前已加载默认安全与合规策略集。管理员可通过 API 配置自定义策略。
              </p>
          </div>
      </div>

      <div className="space-y-3">
          {results.length === 0 && !loading && (
              <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300 text-slate-400">
                  点击上方按钮运行系统合规性检查。
              </div>
          )}

          {loading && (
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
  );
};
