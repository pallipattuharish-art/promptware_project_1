import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  Boxes,
  CheckCircle2,
  CloudRain,
  Globe,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import { useSession } from '../contexts/SessionContext';
import { useSettings } from '../contexts/SettingsContext';

interface PublicStats {
  database_connected: boolean;
  active_emergencies: number;
  available_resources_units: number;
  registered_suppliers: number;
  completed_deliveries: number;
}

const AGENTS = [
  {
    id: 1,
    name: 'Weather Monitoring Agent',
    role: 'Meteorological Risk',
    color: 'text-sky-600 bg-sky-50 border-sky-200',
    desc: 'Evaluates verified meteorological telemetry and rainfall warnings.',
    input: 'Incident coordinates, region name, OpenWeatherMap telemetry',
    output: 'Weather risk level, affected regions, operational warnings',
    guardrail: 'Reports unavailable telemetry honestly; never fabricates weather.',
  },
  {
    id: 2,
    name: 'Emergency Assessment Agent',
    role: 'Triage & Severity',
    color: 'text-[#DC2626] bg-red-50 border-red-200',
    desc: 'Categorizes incidents and scores urgency using transparent rules.',
    input: 'SOS description, category, affected people count',
    output: 'Priority score (1-100), urgency tier, immediate relief needs',
    guardrail: 'Provides transparent reasoning for every priority score.',
  },
  {
    id: 3,
    name: 'Resource Allocation Agent',
    role: 'Inventory Matching',
    color: 'text-[#16A34A] bg-emerald-50 border-emerald-200',
    desc: 'Matches demand against actual inventory without over-allocation.',
    input: 'Live PostgreSQL resources table (quantity - reserved_quantity)',
    output: 'Recommended allocations & detected category shortages',
    guardrail: 'Locked by PostgreSQL row-level transactions to prevent negative stock.',
  },
  {
    id: 4,
    name: 'Route Optimization Agent',
    role: 'Corridor Advisory',
    color: 'text-[#2563EB] bg-blue-50 border-blue-200',
    desc: 'Evaluates Google Maps Routes API options and hazard advisories.',
    input: 'Depot & emergency coordinates, Google Routes API, hazard notes',
    output: 'Primary & alternative routes, travel time, hazard warnings',
    guardrail: 'Explicitly notes routes are not guaranteed hazard-free.',
  },
  {
    id: 5,
    name: 'Supplier Coordination Agent',
    role: 'Procurement Drafts',
    color: 'text-[#F59E0B] bg-amber-50 border-amber-200',
    desc: 'Finds regional suppliers and drafts orders for human approval.',
    input: 'Shortage list, verified regional suppliers & availability',
    output: 'Proposed draft supply orders & supplier match rationale',
    guardrail: 'Never places real orders without coordinator approval.',
  },
  {
    id: 6,
    name: 'Logistics Monitoring Agent',
    role: 'Fleet & Delivery',
    color: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    desc: 'Tracks registered vehicles, delivery progress, and delays.',
    input: 'Vehicle fleet status, last recorded GPS checkpoints, deliveries',
    output: 'Available vehicles, delay alerts, ETA risk summary',
    guardrail: 'Displays last recorded location & timestamp; never fakes GPS.',
  },
  {
    id: 7,
    name: 'Emergency Coordination Agent',
    role: 'Unified Plan',
    color: 'text-[#101B2D] bg-slate-100 border-slate-300',
    desc: 'Synthesizes all 6 specialist outputs into an actionable response plan.',
    input: 'Outputs from Agents 1 through 6',
    output: 'Consolidated response plan, bottlenecks & approval queue item',
    guardrail: 'Mandatory human-in-the-loop review before execution.',
  },
];

export const LandingPage: React.FC = () => {
  const { session } = useSession();
  const { language, setLanguage, t } = useSettings();
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(AGENTS[0]);

  const fetchStats = () => {
    setLoadingStats(true);
    api
      .get('/public/stats')
      .then((res) => setStats(res.data))
      .catch(() => setStats(null))
      .finally(() => setLoadingStats(false));
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#101B2D]">
      {/* Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#101B2D]/95 backdrop-blur-md border-b border-slate-800/80 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-bold tracking-tight">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#DC2626] opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#DC2626]" />
            </span>
            <span>EMERGENCY MANAGEMENT</span>
          </div>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#overview" className="hover:text-white transition">Overview</a>
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#agents" className="hover:text-white transition">AI Agents</a>
            <a href="#roles" className="hover:text-white transition">Portals</a>
            <a href="#workflow" className="hover:text-white transition">Workflow</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'te' : 'en')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1"
            >
              <Globe className="w-3.5 h-3.5 text-blue-400" />
              {language === 'en' ? 'తెలుగు' : 'EN'}
            </button>
            <Link
              to="/safety-guide"
              className="hidden sm:inline-flex px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-semibold hover:bg-amber-500/30 transition"
            >
              {t('safetyGuide')}
            </Link>
            <Link
              to="/shelters"
              className="hidden sm:inline-flex px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
            >
              {t('shelters')}
            </Link>
            <Link
              to="/signin"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition"
            >
              {session ? session.name : 'Sign In'}
            </Link>
            <Link
              to="/dashboard"
              className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-600 text-sm font-semibold text-white shadow-sm shadow-blue-500/30 transition"
            >
              {t('openDashboard')}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#101B2D] text-white pt-20 pb-28 px-4 sm:px-6 hero-grid-bg">
        <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 bg-[#2563EB]/20 rounded-full blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 w-96 h-96 bg-[#DC2626]/15 rounded-full blur-3xl" />

        <div className="relative max-w-5xl mx-auto text-center">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-200 text-xs font-semibold mb-6">
            <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626]" />
            AI-Powered Disaster Decision-Support Platform
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            Smarter Emergency Response.{' '}
            <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
              Faster Relief.
            </span>{' '}
            Safer Communities.
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-slate-300 max-w-3xl mx-auto leading-relaxed">
            An AI-powered disaster management platform connecting emergency teams, suppliers,
            resources and logistics to deliver critical assistance when every second matters.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/safety-guide"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#101B2D] font-bold flex items-center justify-center gap-2 shadow-lg transition"
            >
              {t('quickEmergency')} <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/citizen-sos"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white font-semibold flex items-center justify-center gap-2 shadow-lg shadow-red-600/25 transition"
            >
              {t('getAssistance')} <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/command-center"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white font-semibold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition"
            >
              {t('commandCenter')} <Activity className="w-4 h-4" />
            </Link>
            <Link
              to="/signin"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold flex items-center justify-center gap-2 transition"
            >
              {session ? `Signed in: ${session.name}` : 'Sign In'}
            </Link>
          </div>
          <p className="mt-6 text-xs text-slate-400">
            Decision-support tool only — not a replacement for official emergency services or human coordinators.
          </p>
        </div>
      </section>

      {/* Real Database-Backed Statistics */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 -mt-14">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200/80 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${stats?.database_connected ? 'bg-[#16A34A]' : 'bg-[#F59E0B]'}`} />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Live Platform Database Metrics
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500">
                {stats?.database_connected ? 'Connected to PostgreSQL' : 'Awaiting database configuration'}
              </span>
              <button
                type="button"
                onClick={fetchStats}
                disabled={loadingStats}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5F7FA] hover:bg-slate-200 text-xs font-medium text-slate-700 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingStats ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-red-50/70 border border-red-100">
              <p className="text-xs font-medium text-slate-600">Active Emergencies</p>
              <p className="text-3xl font-extrabold text-[#DC2626] mt-1">
                {stats ? stats.active_emergencies : '—'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-100">
              <p className="text-xs font-medium text-slate-600">Available Relief Units</p>
              <p className="text-3xl font-extrabold text-[#2563EB] mt-1">
                {stats ? stats.available_resources_units : '—'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-100">
              <p className="text-xs font-medium text-slate-600">Verified Suppliers</p>
              <p className="text-3xl font-extrabold text-[#F59E0B] mt-1">
                {stats ? stats.registered_suppliers : '—'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <p className="text-xs font-medium text-slate-600">Completed Deliveries</p>
              <p className="text-3xl font-extrabold text-[#16A34A] mt-1">
                {stats ? stats.completed_deliveries : '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Emergency Overview & Platform Features */}
      <section id="overview" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Core Capabilities</span>
          <h2 className="text-3xl font-bold mt-2">Unified Disaster Supply Chain Coordination</h2>
          <p className="mt-3 text-slate-600">
            Purpose-built for floods, earthquakes, cyclones, landslides, and critical supply disruptions.
          </p>
        </div>
        <div id="features" className="grid md:grid-cols-3 gap-6">
          {[
            { icon: ShieldCheck, badge: 'bg-red-50 text-[#DC2626]', title: 'Citizen SOS & Shelters', desc: 'Consent-based GPS SOS submission, duplicate protection, status tracking, and nearby shelter lookup.' },
            { icon: Boxes, badge: 'bg-emerald-50 text-[#16A34A]', title: 'Atomic Inventory Control', desc: 'Real-time stock levels, expiry tracking, and PostgreSQL row-locked reservations to prevent double allocation.' },
            { icon: Truck, badge: 'bg-blue-50 text-[#2563EB]', title: 'Logistics & Route Advisory', desc: 'Fleet management, recorded delivery checkpoints, and Google Maps Routes API alternative route analysis.' },
            { icon: Bot, badge: 'bg-indigo-50 text-indigo-600', title: '7-Agent Gemini AI System', desc: 'Specialized agents collaborate to assess incidents, forecast shortages, and propose response plans.' },
            { icon: MapPin, badge: 'bg-amber-50 text-[#F59E0B]', title: 'Command Center Map', desc: 'Live incident visualization, severity filtering, weather monitoring, and real-time notifications.' },
            { icon: CheckCircle2, badge: 'bg-slate-100 text-[#101B2D]', title: 'Human-in-the-Loop Safety', desc: 'AI never places orders or dispatches vehicles autonomously—human coordinators review and approve.' },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm card-hover">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${f.badge}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-lg text-[#101B2D]">{f.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive AI Multi-Agent Explorer */}
      <section id="agents" className="bg-white border-y border-slate-200 py-16 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Interactive Architecture</span>
            <h2 className="text-3xl font-bold mt-2">Seven Specialized AI Agents</h2>
            <p className="mt-2 text-slate-600">
              Click any agent below to inspect its inputs, structured JSON outputs, and safety guardrails.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-3">
              {AGENTS.map((a) => {
                const isSelected = selectedAgent.id === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedAgent(a)}
                    className={`text-left p-4 rounded-xl border transition-all ${
                      isSelected
                        ? 'bg-[#101B2D] text-white border-[#101B2D] shadow-md'
                        : 'bg-[#F5F7FA] text-[#101B2D] border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-bold uppercase ${isSelected ? 'text-blue-300' : 'text-[#2563EB]'}`}>
                        Agent {a.id} · {a.role}
                      </span>
                    </div>
                    <h3 className="font-bold mt-1 text-sm">{a.name}</h3>
                    <p className={`text-xs mt-1.5 ${isSelected ? 'text-slate-300' : 'text-slate-600'}`}>
                      {a.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5 bg-[#101B2D] text-white rounded-2xl p-6 shadow-xl border border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <span className="px-3 py-1 rounded-full bg-[#2563EB]/20 text-blue-300 text-xs font-semibold">
                  Agent {selectedAgent.id} Inspector
                </span>
                <CloudRain className="w-5 h-5 text-blue-400" />
              </div>
              <h3 className="text-xl font-bold">{selectedAgent.name}</h3>
              <p className="text-sm text-slate-300 mt-2">{selectedAgent.desc}</p>

              <div className="mt-6 space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700">
                  <p className="text-slate-400 uppercase font-semibold mb-1">Verified Inputs</p>
                  <p className="text-slate-100">{selectedAgent.input}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700">
                  <p className="text-slate-400 uppercase font-semibold mb-1">Structured JSON Output</p>
                  <p className="text-emerald-300">{selectedAgent.output}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
                  <p className="text-amber-300 uppercase font-semibold mb-1">Safety Guardrail</p>
                  <p className="text-amber-100">{selectedAgent.guardrail}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role-Based Portals */}
      <section id="roles" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-3xl font-bold">Five Dedicated Role Experiences</h2>
          <p className="mt-2 text-slate-600">Every user sees tailored tools and strict Row Level Security permissions.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { role: 'Citizen', desc: 'Submit SOS requests, share GPS with consent, track status, find shelters.' },
            { role: 'Emergency Responder', desc: 'Triage SOS alerts, manage incidents, run AI situation assessments.' },
            { role: 'Supplier', desc: 'List relief inventory, manage pricing, accept or dispatch approved orders.' },
            { role: 'Logistics Coordinator', desc: 'Assign vehicles, monitor deliveries, evaluate routes, approve AI plans.' },
            { role: 'Administrator', desc: 'Manage users & roles, inspect audit logs, monitor AI runs & system health.' },
          ].map((item) => (
            <div key={item.role} className="bg-white rounded-xl p-5 border border-slate-200 card-hover">
              <Users className="w-5 h-5 text-[#2563EB] mb-3" />
              <h3 className="font-bold text-sm">{item.role}</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Emergency Response Workflow */}
      <section id="workflow" className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <h2 className="text-3xl font-bold text-center mb-10">How Emergency Response Works</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 text-sm">
          {[
            '1. Citizen submits SOS or responder logs incident',
            '2. Assessment & Weather agents evaluate urgency & risk',
            '3. Resource & Supplier agents locate stock & draft orders',
            '4. Route & Logistics agents match vehicles & corridors',
            '5. Human coordinator reviews & approves dispatch',
          ].map((step) => (
            <div key={step} className="bg-white p-5 rounded-xl border border-slate-200 font-medium shadow-sm">
              {step}
            </div>
          ))}
        </div>
      </section>

      {/* CTA & Footer */}
      <section className="bg-[#101B2D] text-white py-14 px-4 sm:px-6 text-center">
        <h2 className="text-2xl sm:text-3xl font-bold">Ready to Coordinate Faster Relief?</h2>
        <p className="text-slate-300 mt-2 text-sm">
          Access instant safety guidance, SOS reporting, or the Emergency Command Center directly.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <Link to="/signin" className="px-6 py-3 rounded-xl bg-white text-[#101B2D] hover:bg-slate-100 font-semibold text-sm transition">
            {session ? `Signed in as ${session.name}` : 'Sign In'}
          </Link>
          <Link to="/dashboard" className="px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-600 font-semibold text-sm transition">
            Open Operational Dashboard
          </Link>
          <Link to="/safety-guide" className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#101B2D] font-semibold text-sm transition">
            Instant Safety Guide
          </Link>
        </div>
      </section>

      <footer className="bg-[#0B1320] text-slate-400 text-xs py-6 px-4 text-center">
        EMERGENCY MANAGEMENT Platform — Built with React, FastAPI, Supabase & Google Gemini API.
      </footer>
    </div>
  );
};
