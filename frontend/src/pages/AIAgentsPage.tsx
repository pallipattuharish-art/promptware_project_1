import React, { useEffect, useState } from 'react';
import { Bot, CheckCircle, XCircle, Send } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { StatusBadge } from '../components/StatusBadge';
import { api, extractErrorMessage } from '../services/api';
import { Emergency } from '../types';

interface Recommendation {
  id: string;
  recommendation_type: string;
  summary: string;
  approval_status: string;
  created_at: string;
}

const SEVEN_AGENTS = [
  'Weather Monitoring Agent',
  'Emergency Assessment Agent',
  'Resource Allocation Agent',
  'Route Optimization Agent',
  'Supplier Coordination Agent',
  'Logistics Monitoring Agent',
  'Emergency Coordination Agent',
];

export const AIAgentsPage: React.FC = () => {
  const [emergencies, setEmergencies] = useState<Emergency[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [aiRuns, setAiRuns] = useState<any[]>([]);
  const [planResult, setPlanResult] = useState<any>(null);
  const [assistantQuery, setAssistantQuery] = useState('');
  const [assistantReply, setAssistantReply] = useState<any>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [emRes, recRes, runsRes] = await Promise.all([
        api.get('/emergencies'),
        api.get('/ai/recommendations'),
        api.get('/admin/ai-runs').catch(() => ({ data: { items: [] } })),
      ]);
      const list = emRes.data?.items || [];
      setEmergencies(list);
      if (list.length && !selectedId) setSelectedId(list[0].id);
      setRecommendations(recRes.data?.items || []);
      setAiRuns(runsRes.data?.items || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const runSevenAgentWorkflow = async () => {
    if (!selectedId) return;
    setRunning(true);
    setError('');
    setPlanResult(null);
    try {
      const res = await api.post('/ai/generate-response-plan', { emergency_id: selectedId });
      setPlanResult(res.data);
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  const askAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assistantQuery.trim()) return;
    setRunning(true);
    setError('');
    try {
      const res = await api.post('/ai/assistant', { query: assistantQuery });
      setAssistantReply(res.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  const reviewRec = async (id: string, approval_status: 'approved' | 'rejected') => {
    try {
      await api.post(`/ai/recommendations/${id}/review`, { approval_status });
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#101B2D] flex items-center gap-2">
          <Bot className="w-6 h-6 text-[#2563EB]" />
          7-Agent AI Collaboration Hub
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Execute the 7-agent Gemini workflow or query the Command Center Assistant. All AI plans require human approval.
        </p>
      </div>

      {error && <div className="mb-4 p-3 rounded-lg bg-red-50 text-xs text-[#DC2626]">{error}</div>}

      {/* 7-Agent Real Execution Pipeline */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6">
        <h2 className="font-semibold text-base mb-3">7-Agent Execution Status (Real Backend Records)</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SEVEN_AGENTS.map((agentName, idx) => {
            const latest = aiRuns.find((r) => r.agent_name === agentName);
            return (
              <div key={agentName} className="p-3.5 rounded-xl bg-[#F5F7FA] border border-slate-200 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#2563EB]">#{idx + 1}</span>
                  <StatusBadge value={latest ? latest.status : 'not_run'} />
                </div>
                <p className="font-semibold text-[#101B2D]">{agentName}</p>
                <p className="text-slate-500">
                  Last Run: {latest ? new Date(latest.created_at).toLocaleTimeString() : 'Never'}
                </p>
                <p className="text-slate-500">
                  Duration: {latest?.duration_ms != null ? `${latest.duration_ms} ms` : '—'}
                </p>
                {latest?.error_message && (
                  <p className="text-[#DC2626] truncate" title={latest.error_message}>
                    Error: {latest.error_message}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Run 7-Agent Orchestrator */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-lg mb-3">Run 7-Agent Response Plan</h2>
          <div className="flex flex-wrap gap-3">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {emergencies.map((em) => (
                <option key={em.id} value={em.id}>
                  {em.title} ({em.severity})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={running || !selectedId}
              onClick={runSevenAgentWorkflow}
              className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-60"
            >
              {running ? 'Running 7 Agents...' : 'Generate Response Plan'}
            </button>
          </div>

          {planResult && (
            <div className="mt-4 p-4 rounded-lg bg-[#F5F7FA] border border-slate-200 text-xs space-y-2 max-h-72 overflow-y-auto">
              <p className="font-semibold text-[#101B2D]">
                Workflow Status: {planResult.success ? 'Completed (Pending Human Approval)' : 'Partial / Error'}
              </p>
              <pre className="whitespace-pre-wrap text-[11px] text-slate-700">
                {JSON.stringify(planResult.agents?.coordination, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Natural Language Command Center Assistant */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-lg mb-3">Command Center AI Assistant</h2>
          <form onSubmit={askAssistant} className="flex gap-2">
            <input
              value={assistantQuery}
              onChange={(e) => setAssistantQuery(e.target.value)}
              placeholder='e.g. "Flooding reported in Sector 4. What water and food stock is available?"'
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <button
              type="submit"
              disabled={running}
              className="px-4 py-2 rounded-lg bg-[#101B2D] text-white text-sm font-semibold flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" /> Ask
            </button>
          </form>

          {assistantReply && (
            <div className="mt-4 p-4 rounded-lg bg-[#F5F7FA] border border-slate-200 text-xs max-h-72 overflow-y-auto">
              {!assistantReply.success ? (
                <p className="text-[#DC2626] font-medium">{assistantReply.error}</p>
              ) : (
                <div className="space-y-2">
                  <p className="font-semibold text-[#101B2D]">{assistantReply.data?.answer}</p>
                  <ul className="list-disc pl-4 text-slate-600">
                    {(assistantReply.data?.proposed_next_steps || []).map((s: string, i: number) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Human-in-the-loop Recommendations Queue */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h2 className="font-semibold text-lg mb-4">AI Recommendations Awaiting Human Review</h2>
        {recommendations.length === 0 ? (
          <p className="text-sm text-slate-500">No AI recommendations recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {recommendations.map((rec) => (
              <div key={rec.id} className="p-4 rounded-xl bg-[#F5F7FA] border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div className="max-w-2xl">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold uppercase text-[#2563EB]">{rec.recommendation_type}</span>
                    <StatusBadge value={rec.approval_status} />
                  </div>
                  <p className="text-sm text-[#101B2D]">{rec.summary}</p>
                </div>
                {rec.approval_status === 'pending' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => reviewRec(rec.id, 'approved')}
                      className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold flex items-center gap-1"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => reviewRec(rec.id, 'rejected')}
                      className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
