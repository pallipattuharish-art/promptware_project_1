import React, { useState } from 'react';
import { Bell, Eye, Lock, Settings } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { useSettings } from '../contexts/SettingsContext';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings } = useSettings();
  const [tab, setTab] = useState<'accessibility' | 'notifications' | 'privacy'>('accessibility');
  const [msg, setMsg] = useState('');

  const toggleSetting = async (key: keyof typeof settings, value: unknown) => {
    await updateSettings({ [key]: value } as any);
    setMsg('Preferences saved.');
  };

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="w-6 h-6 text-[#2563EB]" />
          Settings & Accessibility
        </h1>
        <p className="text-sm text-slate-600">
          Customize language (English / Telugu), theme, font size, reduced motion, and alert preferences.
        </p>
      </div>

      {msg && <div className="mb-4 p-3 rounded-lg bg-emerald-50 text-xs text-[#16A34A]">{msg}</div>}

      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { id: 'accessibility', label: 'Language & Accessibility', icon: Eye },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'privacy', label: 'Location Privacy', icon: Lock },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 border ${
                tab === t.id ? 'bg-[#101B2D] text-white border-[#101B2D]' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 max-w-2xl">
        {tab === 'accessibility' && (
          <div className="space-y-4 text-sm">
            <div>
              <label className="block font-medium mb-1">Preferred Language</label>
              <select
                value={settings.preferred_language}
                onChange={(e) => toggleSetting('preferred_language', e.target.value)}
                className="px-3 py-2 rounded-lg border text-sm bg-white"
              >
                <option value="en">English</option>
                <option value="te">తెలుగు (Telugu)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Font Size</label>
              <select
                value={settings.font_size}
                onChange={(e) => toggleSetting('font_size', e.target.value)}
                className="px-3 py-2 rounded-lg border text-sm bg-white"
              >
                <option value="normal">Normal</option>
                <option value="large">Large (Readable)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Theme</label>
              <select
                value={settings.theme}
                onChange={(e) => toggleSetting('theme', e.target.value)}
                className="px-3 py-2 rounded-lg border text-sm bg-white"
              >
                <option value="light">Light Theme</option>
                <option value="dark">Dark Theme</option>
              </select>
            </div>
            <label className="flex items-center justify-between p-3 rounded-lg bg-[#F5F7FA] border">
              <span>High Contrast Mode</span>
              <input
                type="checkbox"
                checked={settings.high_contrast}
                onChange={(e) => toggleSetting('high_contrast', e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-lg bg-[#F5F7FA] border">
              <span>Reduced Motion (Disable Animations)</span>
              <input
                type="checkbox"
                checked={settings.reduced_motion}
                onChange={(e) => toggleSetting('reduced_motion', e.target.checked)}
              />
            </label>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-3 text-sm">
            {[
              ['notify_emergency_alerts', 'Emergency Alerts'],
              ['notify_weather_alerts', 'Weather Alerts'],
              ['notify_flood_alerts', 'Flood Alerts'],
              ['notify_earthquake_alerts', 'Earthquake Alerts'],
              ['notify_request_updates', 'SOS Request Updates'],
              ['notify_delivery_updates', 'Delivery Notifications'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between p-3 rounded-lg bg-[#F5F7FA] border">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean((settings as any)[key])}
                  onChange={(e) => toggleSetting(key as any, e.target.checked)}
                />
              </label>
            ))}
          </div>
        )}

        {tab === 'privacy' && (
          <div className="space-y-4 text-sm">
            <label className="flex items-center justify-between p-3 rounded-lg bg-[#F5F7FA] border">
              <span>Allow GPS Location Sharing for SOS & Shelters</span>
              <input
                type="checkbox"
                checked={settings.location_sharing_consent}
                onChange={(e) => toggleSetting('location_sharing_consent', e.target.checked)}
              />
            </label>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
