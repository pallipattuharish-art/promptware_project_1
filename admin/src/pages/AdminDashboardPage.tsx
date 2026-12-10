import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  FileText,
  LogOut,
  Search,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import { supabase } from '../services/supabase';

type Tab = 'overview' | 'users' | 'orders' | 'ai' | 'audit' | 'settings';

export const AdminDashboardPage: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
  const [tab, setTab] = useState<Tab>('overview');
  const [kpis, setKpis] = useState<Record<string, number>>({});
  const [users, setUsers] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [orders, setOrders] = useState<any[]>([]);
  const [aiRuns, setAiRuns] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [error, setError] = useState('');

  const loadData = async () => {
    setError('');
    try {
      const [aRes, uRes, oRes, aiRes, logRes, hRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/users', { params: { search: userSearch || undefined } }),
        api.get('/orders'),
        api.get('/admin/ai-runs'),
        api.get('/admin/audit-logs'),
        api.get('/health'),
      ]);
      setKpis(aRes.data?.kpis || {});
      setUsers(uRes.data?.items || []);
      setOrders(oRes.data?.items || []);
      setAiRuns(aiRes.data?.items || []);
      setAuditLogs(logRes.data?.items || []);
      setHealth(hRes.data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to load admin data');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const changeUserRole = async (userId: string, role: string) => {
    try {
      await api.put(`/admin/users/${userId}/role`, { role });
      loadData();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to update role');
    }
  };

  const approveOrder = async (orderId: string) => {
    try {
      await api.post(`/orders/${orderId}/approve`);
      loadData();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to approve order');
    }
  };

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    onLogout();
  };

  const nav: Array<{ id: Tab; label: string; icon: any }> = [
    { id: 'overview', label: 'System Overview', icon: Activity },
    { id: 'users', label: 'Users & Roles', icon: Users },
    { id: 'orders', label: 'Orders & Approvals', icon: Shield },
    { id: 'ai', label: 'AI Agent Monitoring', icon: Bot },
    { id: 'audit', label: 'Audit Logs', icon: FileText },
    { id: 'settings', label: 'System Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-[#F5F7FA]">
      <aside className="w-64 bg-[#101B2D] text-white flex flex-col justify-between p-4">
        <div>
          <div className="font-bold text-sm tracking-tight mb-6 flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#2563EB]" />
            ADMIN PORTAL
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

        <button
          type="button"
          onClick={handleSignOut}
          className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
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

        {tab === 'users' && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-xl font-bold">User & Role Management</h1>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadData()}
                  placeholder="Search users..."
                  className="pl-9 pr-3 py-1.5 rounded-lg border text-sm"
                />
              </div>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4 font-medium">{u.full_name || '—'}</td>
                    <td className="py-3 pr-4 text-slate-600">{u.email}</td>
                    <td className="py-3 pr-4">
                      <select
                        value={u.role}
                        onChange={(e) => changeUserRole(u.id, e.target.value)}
                        className="px-2.5 py-1 rounded border text-xs bg-white"
                      >
                        <option value="citizen">citizen</option>
                        <option value="emergency_responder">emergency_responder</option>
                        <option value="supplier">supplier</option>
                        <option value="logistics_coordinator">logistics_coordinator</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'orders' && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h1 className="text-xl font-bold mb-4">Supply Orders & Approval Queue</h1>
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="p-4 rounded-lg bg-[#F5F7FA] border flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">Order #{o.id.slice(0, 8)} — ${o.total_amount}</p>
                    <p className="text-xs text-slate-600">Status: {o.status}</p>
                  </div>
                  {o.status === 'pending_approval' && (
                    <button
                      type="button"
                      onClick={() => approveOrder(o.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold"
                    >
                      Approve Order
                    </button>
                  )}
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

        {tab === 'audit' && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h1 className="text-xl font-bold mb-4">Security Audit Logs</h1>
            <div className="space-y-2 text-xs">
              {auditLogs.map((l) => (
                <div key={l.id} className="p-3 rounded bg-[#F5F7FA] border flex justify-between">
                  <span>
                    <strong>{l.action}</strong> on {l.entity_type} ({l.actor_role || 'system'})
                  </span>
                  <span className="text-slate-500">{new Date(l.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h1 className="text-xl font-bold mb-4">Backend Integration Status</h1>
            <pre className="p-4 rounded-lg bg-[#F5F7FA] text-xs">{JSON.stringify(health, null, 2)}</pre>
          </div>
        )}
      </main>
    </div>
  );
};
