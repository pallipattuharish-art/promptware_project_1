import React, { useEffect, useState } from 'react';
import { Activity, Bot, Lock, Settings, Shield } from 'lucide-react';
import { api } from '../services/api';

type Tab = 'overview' | 'ai' | 'settings' | 'restricted';

export const AdminDashboardPage: React.FC = () => {
  const [tab, setTab] = useState<Tab>('overview');
  const [kpis, setKpis] = useState<Record<string, number>>({});
  const [aiRuns, setAiRuns] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [error, setError] = useState('');

  const loadData = async () => {
    setError('');
    try {
      const [aRes, aiRes, hRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/ai-runs'),
        api.get('/health'),
      ]);
      setKpis(aRes.data?.kpis || {});
      setAiRuns(aiRes.data?.items || []);
      setHealth(hRes.data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to load system metrics');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const nav: Array<{ id: Tab; label: string; icon: any }> = [
    { id: 'overview', label: 'System Overview', icon: Activity },
    { id: 'ai', label: 'AI Agent Monitoring', icon: Bot },
    { id: 'settings', label: 'Integration Status', icon: Settings },
    { id: 'restricted', label: 'Restricted Admin Ops', icon: Lock },
  ];

  return (
    <div className="min-h-screen flex bg-[#F5F7FA]">
      <aside className="w-64 bg-[#101B2D] text-white flex flex-col justify-between p-4">
        <div>
          <div className="font-bold text-sm tracking-tight mb-6 flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#2563EB]" />
            SYSTEM MONITOR
          </div>
          <nav className="space-y-1">
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    tab === item.id ? 'bg-[#2563EB] text-white' : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="text-xs text-slate-400 border-t border-slate-800 pt-3">
          Read-only operational telemetry. Privileged admin actions are disabled in public mode.
        </div>
      </aside>

      <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
        {error && <div className="mb-4 p-3 rounded-lg bg-red-50 text-xs text-[#DC2626]">{error}</div>}

        {tab === 'overview' && (
          <div>
            <h1 className="text-2xl font-bold mb-6">System Overview</h1>
            <div className="grid sm:grid-cols-3 gap-4">
              {Object.entries(kpis).map(([k, v]) => (
                <div key={k} className="bg-white rounded-xl border border-slate-200 p-4">
                  <p className="text-xs uppercase text-slate-500">{k.replace(/_/g, ' ')}</p>
                  <p className="text-2xl font-bold text-[#101B2D] mt-1">{v}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'ai' && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h1 className="text-xl font-bold mb-4">AI Agent Runs</h1>
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b">
                <tr>
                  <th className="py-2 pr-4">Agent</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Duration</th>
                  <th className="py-2">Error</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {aiRuns.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-4 font-medium">{r.agent_name}</td>
                    <td className="py-2.5 pr-4">{r.status}</td>
                    <td className="py-2.5 pr-4">{r.duration_ms ? `${r.duration_ms} ms` : '—'}</td>
                    <td className="py-2.5 text-xs text-[#DC2626]">{r.error_message || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'settings' && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h1 className="text-xl font-bold mb-4">Backend Integration Status</h1>
            <pre className="p-4 rounded-lg bg-[#F5F7FA] text-xs">{JSON.stringify(health, null, 2)}</pre>
          </div>
        )}

        {tab === 'restricted' && (
          <div className="bg-amber-50 rounded-xl border border-amber-200 p-6 max-w-2xl">
            <h1 className="text-lg font-bold text-amber-900 flex items-center gap-2">
              <Lock className="w-5 h-5" />
              Privileged Admin Operations Disabled
            </h1>
            <p className="text-sm text-amber-800 mt-2">
              User role management, security audit logs, and sensitive administrative overrides are
              disabled in public mode and remain protected by server-side authorization on the backend.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};
