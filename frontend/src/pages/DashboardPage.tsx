import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, Bot, Boxes, Building2, ShieldAlert, Truck } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { useAuth } from '../contexts/AuthContext';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  const cards = [
    {
      title: 'Citizen SOS & Shelters',
      desc: 'Submit emergency assistance requests, track response updates, and locate open shelters.',
      to: '/citizen-sos',
      icon: ShieldAlert,
      color: 'text-[#DC2626] bg-red-50',
      roles: ['citizen', 'emergency_responder', 'admin'],
    },
    {
      title: 'Emergency Command Center',
      desc: 'Monitor active incidents, severity KPIs, disaster map, and analytics.',
      to: '/command-center',
      icon: Activity,
      color: 'text-[#2563EB] bg-blue-50',
      roles: ['emergency_responder', 'logistics_coordinator', 'admin'],
    },
    {
      title: 'AI Multi-Agent Hub',
      desc: 'Run the 7-agent Gemini response workflow and review human-approval recommendations.',
      to: '/ai-agents',
      icon: Bot,
      color: 'text-purple-700 bg-purple-50',
      roles: ['emergency_responder', 'logistics_coordinator', 'admin'],
    },
    {
      title: 'Resources & Inventory',
      desc: 'Manage relief supplies, track expiry dates, and reserve stock safely.',
      to: '/resources',
      icon: Boxes,
      color: 'text-[#16A34A] bg-emerald-50',
      roles: ['supplier', 'emergency_responder', 'logistics_coordinator', 'admin'],
    },
    {
      title: 'Supplier Portal',
      desc: 'Manage supplier business details and accept or dispatch incoming supply orders.',
      to: '/suppliers',
      icon: Building2,
      color: 'text-amber-700 bg-amber-50',
      roles: ['supplier', 'logistics_coordinator', 'admin'],
    },
    {
      title: 'Logistics & Fleet',
      desc: 'Register vehicles, track deliveries, and evaluate alternative routes.',
      to: '/logistics',
      icon: Truck,
      color: 'text-[#101B2D] bg-slate-100',
      roles: ['logistics_coordinator', 'emergency_responder', 'admin'],
    },
  ].filter((c) => !user || c.roles.includes(user.role));

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#101B2D]">
          Welcome, {user?.full_name || user?.email}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Role: <span className="font-semibold capitalize">{user?.role.replace(/_/g, ' ')}</span>
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.to}
              to={c.to}
              className="bg-white rounded-xl p-6 border border-slate-200 hover:border-[#2563EB] shadow-sm transition group"
            >
              <div className={`w-11 h-11 rounded-lg flex items-center justify-center mb-4 ${c.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-semibold text-lg text-[#101B2D] group-hover:text-[#2563EB]">
                {c.title}
              </h2>
              <p className="text-sm text-slate-600 mt-1.5">{c.desc}</p>
            </Link>
          );
        })}
      </div>
    </DashboardLayout>
  );
};
