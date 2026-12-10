import React, { useState } from 'react';
import { Bell, Eye, Lock, Settings, Trash2, User } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import { api, extractErrorMessage } from '../services/api';
import { supabase } from '../services/supabase';

export const SettingsPage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const { settings, updateSettings } = useSettings();
  const [tab, setTab] = useState<'profile' | 'notifications' | 'privacy' | 'accessibility'>('profile');

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [region, setRegion] = useState(user?.region || '');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.put('/auth/me', { full_name: fullName, phone, region });
      await refreshProfile();
      if (newPassword && supabase) {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) throw error;
        setNewPassword('');
      }
      setMsg('Profile saved to Supabase.');
    } catch (error) {
      setErr(extractErrorMessage(error));
    }
  };

  const toggleSetting = async (key: keyof typeof settings, value: unknown) => {
    setMsg('');
    setErr('');
    try {
      await updateSettings({ [key]: value } as any);
      setMsg('Settings saved.');
    } catch (error) {
      setErr(extractErrorMessage(error));
    }
  };

  const requestDeletion = async () => {
    if (!window.confirm('Submit an account deletion request to administrators?')) return;
    try {
      await api.post('/settings/request-deletion');
      await updateSettings({ deletion_requested: true });
      setMsg('Account deletion request recorded.');
    } catch (error) {
      setErr(extractErrorMessage(error));
    }
  };

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="w-6 h-6 text-[#2563EB]" />
          Account Settings & Preferences
        </h1>
        <p className="text-sm text-slate-600">All preferences are persisted in Supabase PostgreSQL.</p>
      </div>

      {msg && <div className="mb-4 p-3 rounded-lg bg-emerald-50 text-xs text-[#16A34A]">{msg}</div>}
      {err && <div className="mb-4 p-3 rounded-lg bg-red-50 text-xs text-[#DC2626]">{err}</div>}

      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { id: 'profile', label: 'Profile & Password', icon: User },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'privacy', label: 'Privacy', icon: Lock },
          { id: 'accessibility', label: 'Language & Accessibility', icon: Eye },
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
        {tab === 'profile' && (
          <form onSubmit={saveProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Full Name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Phone Number</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Location / Region</label>
              <input value={region} onChange={(e) => setRegion(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">New Password (optional)</label>
              <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Leave blank to keep current" className="w-full px-3 py-2 rounded-lg border text-sm" />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-semibold">
              Save Profile
            </button>
          </form>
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
            <div>
              <label className="block font-medium mb-1">Profile Visibility</label>
              <select
                value={settings.profile_visibility}
                onChange={(e) => toggleSetting('profile_visibility', e.target.value)}
                className="px-3 py-2 rounded-lg border text-sm bg-white"
              >
                <option value="responders_only">Authorized Responders Only</option>
                <option value="private">Private</option>
              </select>
            </div>
            <div className="pt-4 border-t">
              <button
                type="button"
                onClick={requestDeletion}
                disabled={settings.deletion_requested}
                className="px-4 py-2 rounded-lg bg-red-50 text-[#DC2626] border border-red-200 text-xs font-semibold flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                {settings.deletion_requested ? 'Deletion Request Submitted' : 'Request Account Deletion'}
              </button>
            </div>
          </div>
        )}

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
      </div>
    </DashboardLayout>
  );
};
