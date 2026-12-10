import React, { useState } from 'react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { useAuth } from '../contexts/AuthContext';
import { api, extractErrorMessage } from '../services/api';

export const ProfilePage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [organization, setOrganization] = useState(user?.organization || '');
  const [region, setRegion] = useState(user?.region || '');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.put('/auth/me', { full_name: fullName, phone, organization, region });
      await refreshProfile();
      setMsg('Profile updated successfully.');
    } catch (error) {
      setErr(extractErrorMessage(error));
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-xl bg-white rounded-xl border border-slate-200 p-6">
        <h1 className="text-xl font-bold text-[#101B2D] mb-4">My Profile</h1>
        {msg && <div className="mb-3 p-3 rounded bg-emerald-50 text-xs text-[#16A34A]">{msg}</div>}
        {err && <div className="mb-3 p-3 rounded bg-red-50 text-xs text-[#DC2626]">{err}</div>}
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Organization</label>
            <input value={organization} onChange={(e) => setOrganization(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Region</label>
            <input value={region} onChange={(e) => setRegion(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <button type="submit" className="px-5 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold">
            Save Changes
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
};
