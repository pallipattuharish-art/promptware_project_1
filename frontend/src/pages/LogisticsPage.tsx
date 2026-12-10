import React, { useEffect, useState } from 'react';
import { Navigation, Plus, Truck } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { DisasterMap } from '../components/DisasterMap';
import { StatusBadge } from '../components/StatusBadge';
import { api, extractErrorMessage } from '../services/api';
import { Delivery, Vehicle } from '../types';

export const LogisticsPage: React.FC = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [routeResult, setRouteResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [showAddVehicle, setShowAddVehicle] = useState(false);

  const [regNo, setRegNo] = useState('');
  const [vType, setVType] = useState('truck');
  const [capacity, setCapacity] = useState(3000);
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');

  const [originLat, setOriginLat] = useState(13.0604);
  const [originLng, setOriginLng] = useState(80.2496);
  const [destLat, setDestLat] = useState(13.0827);
  const [destLng, setDestLng] = useState(80.2707);

  const loadData = async () => {
    try {
      const [vRes, dRes] = await Promise.all([api.get('/vehicles'), api.get('/deliveries')]);
      setVehicles(vRes.data?.items || []);
      setDeliveries(dRes.data?.items || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/vehicles', {
        registration_number: regNo,
        vehicle_type: vType,
        capacity_kg: Number(capacity),
        driver_name: driverName,
        driver_phone: driverPhone,
      });
      setShowAddVehicle(false);
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleComputeRoutes = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/logistics/routes', {
        origin_lat: Number(originLat),
        origin_lng: Number(originLng),
        dest_lat: Number(destLat),
        dest_lng: Number(destLng),
      });
      setRouteResult(res.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#101B2D] flex items-center gap-2">
            <Truck className="w-6 h-6 text-[#2563EB]" />
            Logistics, Fleet & Route Advisory
          </h1>
          <p className="text-sm text-slate-600">
            Displays recorded vehicle locations and Google Maps Routes API calculations (never fabricated GPS).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddVehicle((s) => !s)}
          className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Register Vehicle
        </button>
      </div>

      {error && <div className="mb-4 p-3 rounded-lg bg-red-50 text-xs text-[#DC2626]">{error}</div>}

      {showAddVehicle && (
        <form onSubmit={handleAddVehicle} className="mb-6 bg-white rounded-xl border p-5 grid sm:grid-cols-3 gap-4">
          <input required placeholder="Registration #" value={regNo} onChange={(e) => setRegNo(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <select value={vType} onChange={(e) => setVType(e.target.value)} className="px-3 py-2 rounded-lg border text-sm bg-white">
            {['truck', 'van', 'ambulance', 'boat', 'helicopter', 'pickup'].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input required type="number" min={100} placeholder="Capacity (kg)" value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="Driver Name" value={driverName} onChange={(e) => setDriverName(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="Driver Phone" value={driverPhone} onChange={(e) => setDriverPhone(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAddVehicle(false)} className="px-3 py-2 text-sm text-slate-600">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#16A34A] text-white text-sm font-semibold">Save</button>
          </div>
        </form>
      )}

      {/* Live Fleet Map */}
      <div className="mb-6">
        <DisasterMap vehicles={vehicles} heightClass="h-80" />
      </div>

      {/* Route Evaluator */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6">
        <h2 className="font-semibold text-lg flex items-center gap-2 mb-3">
          <Navigation className="w-5 h-5 text-[#2563EB]" /> Google Maps Routes Evaluator
        </h2>
        <form onSubmit={handleComputeRoutes} className="grid sm:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Origin Lat</label>
            <input type="number" step="any" value={originLat} onChange={(e) => setOriginLat(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Origin Lng</label>
            <input type="number" step="any" value={originLng} onChange={(e) => setOriginLng(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Dest Lat</label>
            <input type="number" step="any" value={destLat} onChange={(e) => setDestLat(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Dest Lng</label>
            <input type="number" step="any" value={destLng} onChange={(e) => setDestLng(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#101B2D] text-white text-sm font-semibold">
            Evaluate Routes
          </button>
        </form>

        {routeResult && (
          <div className="mt-4 p-4 rounded-lg bg-[#F5F7FA] border border-slate-200 text-xs space-y-2">
            <p className="text-amber-800 font-medium">{routeResult.disclaimer}</p>
            {!routeResult.available ? (
              <p className="text-[#DC2626]">{routeResult.reason}</p>
            ) : (
              <div className="space-y-2">
                {routeResult.routes.map((r: any) => (
                  <div key={r.index} className="p-2.5 bg-white rounded border">
                    <span className="font-semibold">{r.summary}</span> — {r.distance_km} km ({r.duration_minutes} mins)
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-lg mb-4">Registered Fleet</h2>
          <div className="space-y-3">
            {vehicles.map((v) => (
              <div key={v.id} className="p-3.5 rounded-lg bg-[#F5F7FA] border border-slate-200 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{v.registration_number} ({v.vehicle_type})</span>
                  <StatusBadge value={v.status} />
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Driver: {v.driver_name} | Capacity: {v.capacity_kg} kg
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Last Recorded Location: {v.current_location || 'Unavailable'}{' '}
                  {v.last_location_at ? `(${new Date(v.last_location_at).toLocaleString()})` : ''}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-lg mb-4">Relief Deliveries</h2>
          {deliveries.length === 0 ? (
            <p className="text-sm text-slate-500">No deliveries scheduled yet.</p>
          ) : (
            <div className="space-y-3">
              {deliveries.map((d) => (
                <div key={d.id} className="p-3.5 rounded-lg bg-[#F5F7FA] border border-slate-200 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">#{d.id.slice(0, 8)}</span>
                    <StatusBadge value={d.status} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {d.origin_address} → {d.destination_address}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
