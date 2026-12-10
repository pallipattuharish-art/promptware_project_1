import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, RefreshCw, Plus, Search, Navigation, MapPin } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { DisasterMap, buildDirectionsUrl, ResponderLocationMarker } from '../components/DisasterMap';
import { SkeletonCard } from '../components/SkeletonCard';
import { StatusBadge } from '../components/StatusBadge';
import { api, extractErrorMessage } from '../services/api';
import { supabase } from '../services/supabase';
import { Emergency, Shelter, Vehicle } from '../types';

export const CommandCenterPage: React.FC = () => {
  const [kpis, setKpis] = useState<Record<string, number>>({});
  const [chartData, setChartData] = useState<Array<{ name: string; value: number }>>([]);
  const [regionData, setRegionData] = useState<Array<{ name: string; value: number }>>([]);
  const [dailyData, setDailyData] = useState<Array<{ date: string; count: number }>>([]);
  const [emergencies, setEmergencies] = useState<Emergency[]>([]);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [responders, setResponders] = useState<ResponderLocationMarker[]>([]);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [realtimeLive, setRealtimeLive] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [focusLocation, setFocusLocation] = useState<{ lat: number; lng: number; label?: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState('Flood');
  const [newSeverity, setNewSeverity] = useState('high');
  const [newRegion, setNewRegion] = useState('');
  const [newAffected, setNewAffected] = useState(50);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [analyticsRes, emRes, shRes, vRes, respRes] = await Promise.all([
        api.get('/admin/analytics', {
          params: {
            start_date: startDate || undefined,
            end_date: endDate || undefined,
          },
        }),
        api.get('/emergencies', {
          params: {
            search: search || undefined,
            severity: severityFilter || undefined,
          },
        }),
        api.get('/emergencies/shelters'),
        api.get('/vehicles'),
        api.get('/logistics/responder-locations').catch(() => ({ data: { items: [] } })),
      ]);
      setKpis(analyticsRes.data?.kpis || {});
      setChartData(analyticsRes.data?.emergencies_by_category || []);
      setRegionData(analyticsRes.data?.emergencies_by_region || []);
      setDailyData(analyticsRes.data?.daily_incidents || []);
      setEmergencies(emRes.data?.items || []);
      setShelters(shRes.data?.items || []);
      setVehicles(vRes.data?.items || []);
      setResponders(respRes.data?.items || []);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [severityFilter, startDate, endDate]);

  useEffect(() => {
    const sb = supabase;
    if (!sb) return;
    const channel = sb
      .channel('command-center-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'emergencies' }, () => loadAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'emergency_requests' }, () => loadAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'responder_locations' }, () => loadAll())
      .subscribe((status) => {
        setRealtimeLive(status === 'SUBSCRIBED');
      });
    return () => {
      sb.removeChannel(channel);
    };
  }, []);

  const exportCSV = () => {
    const headers = ['ID', 'Title', 'Category', 'Region', 'Severity', 'Status', 'AffectedPeople', 'CreatedAt'];
    const rows = emergencies.map((e) => [
      e.id,
      `"${(e.title || '').replace(/"/g, '""')}"`,
      e.category,
      `"${(e.region || '').replace(/"/g, '""')}"`,
      e.severity,
      e.status,
      e.affected_people,
      e.created_at,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `emergencies-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(loadAll, 30000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, severityFilter]);

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await api.put(`/emergencies/${id}`, { status });
      loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/emergencies', {
        title: newTitle,
        description: newDesc,
        category: newCategory,
        severity: newSeverity,
        region: newRegion,
        affected_people: Number(newAffected),
      });
      setShowCreate(false);
      setNewTitle('');
      setNewDesc('');
      setNewRegion('');
      loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const kpiCards = [
    { label: 'Active Emergencies', value: kpis.active_emergencies ?? 0, color: 'text-[#DC2626]' },
    { label: 'People Requiring Assistance', value: kpis.people_requiring_assistance ?? 0, color: 'text-[#101B2D]' },
    { label: 'Available Relief Supplies', value: kpis.available_relief_supplies ?? 0, color: 'text-[#2563EB]' },
    { label: 'Pending Orders', value: kpis.pending_orders ?? 0, color: 'text-[#F59E0B]' },
    { label: 'Active Vehicles', value: kpis.active_vehicles ?? 0, color: 'text-[#2563EB]' },
    { label: 'Successful Deliveries', value: kpis.successful_deliveries ?? 0, color: 'text-[#16A34A]' },
  ];

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#101B2D]">Emergency Command Center</h1>
          <p className="text-sm text-slate-600">
            Live database-backed operational overview
            {realtimeLive && <span className="ml-2 text-xs text-[#16A34A] font-semibold">· Realtime Connected</span>}
            {lastUpdated && <span className="ml-2 text-xs text-slate-400">· Updated {lastUpdated}</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Analytics start date"
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="Analytics end date"
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
          />
          <button
            type="button"
            onClick={exportCSV}
            className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`px-3 py-2 rounded-lg border text-xs font-semibold transition ${
              autoRefresh
                ? 'bg-emerald-50 border-emerald-300 text-[#16A34A]'
                : 'bg-white border-slate-300 text-slate-600'
            }`}
          >
            Auto-Refresh: {autoRefresh ? 'ON (30s)' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={loadAll}
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm font-medium flex items-center gap-1.5 hover:bg-slate-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => setShowCreate((s) => !s)}
            className="px-4 py-2 rounded-lg bg-[#DC2626] text-white text-sm font-semibold flex items-center gap-1.5 hover:bg-red-700"
          >
            <Plus className="w-4 h-4" /> Log Emergency
          </button>
        </div>
      </div>

      {error && <div className="mb-4 p-3 rounded-lg bg-red-50 text-xs text-[#DC2626]">{error}</div>}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} lines={1} />)
          : kpiCards.map((k, idx) => (
              <motion.div
                key={k.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm"
              >
                <p className="text-xs text-slate-500">{k.label}</p>
                <p className={`text-2xl font-bold mt-1 ${k.color}`}>{k.value}</p>
              </motion.div>
            ))}
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="mb-6 bg-white rounded-xl border border-slate-200 p-5 grid sm:grid-cols-2 gap-4">
          <input required placeholder="Emergency Title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="Region" value={newRegion} onChange={(e) => setNewRegion(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="px-3 py-2 rounded-lg border text-sm bg-white">
            {['Flood', 'Earthquake', 'Cyclone', 'Fire', 'Landslide', 'Medical Emergency', 'Food Shortage', 'Water Shortage', 'Other'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select value={newSeverity} onChange={(e) => setNewSeverity(e.target.value)} className="px-3 py-2 rounded-lg border text-sm bg-white">
            {['low', 'medium', 'high', 'critical'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input type="number" min={0} placeholder="Affected People" value={newAffected} onChange={(e) => setNewAffected(Number(e.target.value))} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="Description" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold">Save Incident</button>
          </div>
        </form>
      )}

      {/* Map + Charts */}
      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2">
          <DisasterMap emergencies={emergencies} shelters={shelters} vehicles={vehicles} responders={responders} focusLocation={focusLocation} />
        </div>
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold text-[#101B2D] mb-3">Incidents by Category</h3>
            <div className="h-44">
              {chartData.length === 0 ? (
                <p className="text-xs text-slate-500">No incident data to chart yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold text-[#101B2D] mb-3">Daily Incident Trend ({regionData.length} regions)</h3>
            <div className="h-40">
              {dailyData.length === 0 ? (
                <p className="text-xs text-slate-500">No daily trend data yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyData}>
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" stroke="#DC2626" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Incidents Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-semibold text-lg">Active & Monitored Incidents</h2>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadAll()}
                placeholder="Search title or region..."
                className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b">
              <tr>
                <th className="py-2 pr-4">Title</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4">Region</th>
                <th className="py-2 pr-4">Severity</th>
                <th className="py-2 pr-4">Affected</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Location Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {emergencies.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    No emergencies found.
                  </td>
                </tr>
              ) : (
                emergencies.map((em) => (
                  <tr key={em.id}>
                    <td className="py-3 pr-4 font-medium">
                      {em.title}
                      {em.is_simulated && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                          SIMULATED
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4">{em.category}</td>
                    <td className="py-3 pr-4 text-slate-600">{em.region}</td>
                    <td className="py-3 pr-4"><StatusBadge value={em.severity} /></td>
                    <td className="py-3 pr-4">{em.affected_people}</td>
                    <td className="py-3 pr-4">
                      <select
                        value={em.status}
                        onChange={(e) => handleStatusChange(em.id, e.target.value)}
                        aria-label={`Status for ${em.title}`}
                        className="px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                      >
                        <option value="active">active</option>
                        <option value="monitoring">monitoring</option>
                        <option value="contained">contained</option>
                        <option value="resolved">resolved</option>
                      </select>
                    </td>
                    <td className="py-3">
                      {em.latitude != null && em.longitude != null ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setFocusLocation({ lat: em.latitude!, lng: em.longitude!, label: em.title });
                              window.scrollTo({ top: 180, behavior: 'smooth' });
                            }}
                            className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[#101B2D] text-xs font-semibold flex items-center gap-1"
                          >
                            <MapPin className="w-3 h-3" /> Map
                          </button>
                          <a
                            href={buildDirectionsUrl(em.latitude, em.longitude)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1"
                          >
                            <Navigation className="w-3 h-3" /> Go
                          </a>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">No GPS</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};
