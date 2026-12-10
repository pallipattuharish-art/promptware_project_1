import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bot,
  Boxes,
  Building2,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Truck,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import { NotificationBell } from '../components/NotificationBell';

export const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, signOut } = useAuth();
  const { language, setLanguage } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, roles: ['citizen', 'emergency_responder', 'supplier', 'logistics_coordinator', 'admin'] },
    { to: '/safety-guide', label: 'Safety Guide & AI', icon: ShieldCheck, roles: ['citizen', 'emergency_responder', 'supplier', 'logistics_coordinator', 'admin'] },
    { to: '/citizen-sos', label: 'Citizen SOS & Shelters', icon: ShieldAlert, roles: ['citizen', 'emergency_responder', 'admin'] },
    { to: '/responder', label: 'Responder Ops', icon: ShieldCheck, roles: ['emergency_responder', 'admin'] },
    { to: '/command-center', label: 'Command Center', icon: Activity, roles: ['emergency_responder', 'logistics_coordinator', 'admin'] },
    { to: '/ai-agents', label: 'AI Multi-Agent Hub', icon: Bot, roles: ['emergency_responder', 'logistics_coordinator', 'admin'] },
    { to: '/resources', label: 'Resources & Inventory', icon: Boxes, roles: ['supplier', 'emergency_responder', 'logistics_coordinator', 'admin'] },
    { to: '/suppliers', label: 'Supplier Portal', icon: Building2, roles: ['supplier', 'logistics_coordinator', 'admin'] },
    { to: '/logistics', label: 'Logistics & Fleet', icon: Truck, roles: ['logistics_coordinator', 'emergency_responder', 'admin'] },
    { to: '/settings', label: 'Settings & Language', icon: Settings, roles: ['citizen', 'emergency_responder', 'supplier', 'logistics_coordinator', 'admin'] },
    { to: '/profile', label: 'My Profile', icon: UserCircle, roles: ['citizen', 'emergency_responder', 'supplier', 'logistics_coordinator', 'admin'] },
  ].filter((item) => !user || item.roles.includes(user.role));

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7FA]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#101B2D] text-white transform transition-transform lg:translate-x-0 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
          <Link to="/" className="font-bold tracking-tight text-sm flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
            EMERGENCY MANAGEMENT
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-300"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-800">
          <div className="text-xs text-slate-400 mb-2">
            Signed in as <span className="text-white font-medium">{user?.full_name || user?.email}</span>
            <div className="mt-0.5 uppercase tracking-wider text-[10px] text-blue-400">
              {user?.role?.replace(/_/g, ' ')}
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
            Decision-Support Platform — Simulated demo records are visibly tagged [SIMULATED]
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'te' : 'en')}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold flex items-center gap-1 hover:bg-slate-50"
            >
              <Globe className="w-3.5 h-3.5 text-[#2563EB]" />
              {language === 'en' ? 'తెలుగు' : 'EN'}
            </button>
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 p-4 pb-20 lg:pb-8 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 flex items-center justify-around py-2 px-2"
        >
          <Link to="/safety-guide" className="flex flex-col items-center text-[11px] font-medium text-slate-600">
            <ShieldCheck className="w-5 h-5 text-[#2563EB]" />
            Safety
          </Link>
          <Link to="/citizen-sos" className="flex flex-col items-center text-[11px] font-bold text-[#DC2626]">
            <ShieldAlert className="w-5 h-5 text-[#DC2626]" />
            SOS
          </Link>
          <Link to="/dashboard" className="flex flex-col items-center text-[11px] font-medium text-slate-600">
            <LayoutDashboard className="w-5 h-5" />
            Home
          </Link>
          <Link to="/settings" className="flex flex-col items-center text-[11px] font-medium text-slate-600">
            <Settings className="w-5 h-5" />
            Settings
          </Link>
        </nav>
      </div>
    </div>
  );
};
