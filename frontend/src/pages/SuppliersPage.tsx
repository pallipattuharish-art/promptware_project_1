import React, { useEffect, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { StatusBadge } from '../components/StatusBadge';
import { api, extractErrorMessage } from '../services/api';
import { Supplier, SupplyOrder } from '../types';

export const SuppliersPage: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [orders, setOrders] = useState<SupplyOrder[]>([]);
  const [error, setError] = useState('');
  const [showRegister, setShowRegister] = useState(false);

  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [region, setRegion] = useState('');
  const [address, setAddress] = useState('');

  const loadData = async () => {
    try {
      const [supRes, ordRes] = await Promise.all([api.get('/suppliers'), api.get('/orders')]);
      setSuppliers(supRes.data?.items || []);
      setOrders(ordRes.data?.items || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/suppliers', {
        business_name: businessName,
        contact_name: contactName,
        contact_email: contactEmail,
        contact_phone: contactPhone,
        region,
        address,
        categories: ['Drinking Water', 'Food Packages'],
      });
      setShowRegister(false);
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const respondOrder = async (orderId: string, action: 'accepted' | 'rejected' | 'dispatched') => {
    try {
      await api.post(`/orders/${orderId}/respond`, { action });
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#101B2D] flex items-center gap-2">
            <Building2 className="w-6 h-6 text-[#F59E0B]" />
            Supplier Portal & Order Management
          </h1>
          <p className="text-sm text-slate-600">Manage regional supplier profiles and respond to supply orders.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowRegister((s) => !s)}
          className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Register Supplier
        </button>
      </div>

      {error && <div className="mb-4 p-3 rounded-lg bg-red-50 text-xs text-[#DC2626]">{error}</div>}

      {showRegister && (
        <form onSubmit={handleRegister} className="mb-6 bg-white rounded-xl border p-5 grid sm:grid-cols-2 gap-4">
          <input required placeholder="Business Name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="Contact Name" value={contactName} onChange={(e) => setContactName(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <input required type="email" placeholder="Contact Email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="Contact Phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="Region" value={region} onChange={(e) => setRegion(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="Address" value={address} onChange={(e) => setAddress(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowRegister(false)} className="px-3 py-2 text-sm text-slate-600">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#16A34A] text-white text-sm font-semibold">Submit</button>
          </div>
        </form>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-lg mb-4">Registered Suppliers</h2>
          {suppliers.length === 0 ? (
            <p className="text-sm text-slate-500">No supplier profiles found.</p>
          ) : (
            <div className="space-y-3">
              {suppliers.map((s) => (
                <div key={s.id} className="p-4 rounded-lg bg-[#F5F7FA] border border-slate-200 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{s.business_name}</span>
                    <StatusBadge value={s.is_verified ? 'verified' : 'pending'} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{s.region} — {s.address}</p>
                  <p className="text-xs text-slate-500 mt-1">{s.contact_name} ({s.contact_phone})</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-lg mb-4">Supply Orders</h2>
          {orders.length === 0 ? (
            <p className="text-sm text-slate-500">No supply orders yet.</p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="p-4 rounded-lg bg-[#F5F7FA] border border-slate-200 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Order #{o.id.slice(0, 8)}</span>
                    <StatusBadge value={o.status} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">Total: ${o.total_amount.toFixed(2)}</p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => respondOrder(o.id, 'accepted')}
                      className="px-2.5 py-1 rounded bg-[#16A34A] text-white text-xs font-semibold"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => respondOrder(o.id, 'dispatched')}
                      className="px-2.5 py-1 rounded bg-[#2563EB] text-white text-xs font-semibold"
                    >
                      Mark Dispatched
                    </button>
                    <button
                      type="button"
                      onClick={() => respondOrder(o.id, 'rejected')}
                      className="px-2.5 py-1 rounded bg-[#DC2626] text-white text-xs font-semibold"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
