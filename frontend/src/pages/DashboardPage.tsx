import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, Bot, Boxes, Building2, Home, Settings, ShieldAlert, ShieldCheck, Truck } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';

export const DashboardPage: React.FC = () => {
  const cards = [
    {
      title: 'Instant Safety Guide & AI Help',
      desc: 'Access preloaded Flood, Earthquake, Cyclone, Landslide & Fire instructions in English and Telugu.',
      to: '/safety-guide',
      icon: ShieldCheck,
      color: 'text-amber-700 bg-amber-50',
    },
    {
      title: 'Citizen SOS & Shelters',
      desc: 'Submit emergency assistance requests, track response updates, and locate verified shelters.',
      to: '/citizen-sos',
      icon: ShieldAlert,
      color: 'text-[#DC2626] bg-red-50',
    },
    {
      title: 'Verified Shelters & Map',
      desc: 'Explore verified shelter locations, open capacity, and live GPS directions.',
      to: '/shelters',
      icon: Home,
      color: 'text-[#16A34A] bg-emerald-50',
    },
    {
      title: 'Emergency Command Center',
      desc: 'Monitor active incidents, severity KPIs, live disaster map, and exportable analytics.',
      to: '/command-center',
      icon: Activity,
      color: 'text-[#2563EB] bg-blue-50',
    },
    {
      title: 'AI Multi-Agent Hub',
      desc: 'View the 7-agent Gemini pipeline status, recommendations, and Command Center assistant.',
      to: '/ai-agents',
      icon: Bot,
      color: 'text-purple-700 bg-purple-50',
    },
    {
      title: 'Resources & Inventory',
      desc: 'Manage relief supplies, track expiry dates, and reserve stock safely.',
      to: '/resources',
      icon: Boxes,
      color: 'text-[#16A34A] bg-emerald-50',
    },
    {
      title: 'Supplier Portal',
      desc: 'View regional supplier profiles and relief supply orders.',
      to: '/suppliers',
      icon: Building2,
      color: 'text-amber-700 bg-amber-50',
    },
    {
      title: 'Logistics & Fleet',
      desc: 'Track registered vehicles, deliveries, and evaluate alternative routes.',
      to: '/logistics',
      icon: Truck,
      color: 'text-[#101B2D] bg-slate-100',
    },
    {
      title: 'Settings & Accessibility',
      desc: 'Switch between English & Telugu, Light/Dark theme, font size, and reduced motion.',
      to: '/settings',
      icon: Settings,
      color: 'text-slate-700 bg-slate-100',
    },
  ];

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#101B2D]">
          Emergency Management Operations Hub
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Open-access disaster response, safety guidance, and supply chain coordination.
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
