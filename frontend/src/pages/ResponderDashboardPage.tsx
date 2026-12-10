import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Crosshair, Navigation, RefreshCw, ShieldCheck } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { StatusBadge } from '../components/StatusBadge';
import { buildDirectionsUrl } from '../components/DisasterMap';
import { api, extractErrorMessage } from '../services/api';
import { EmergencyRequest } from '../types';

export const ResponderDashboardPage: React.FC = () => {
  const [requests, setRequests] = useState<Array<EmergencyRequest & { assigned_responder_id?: string; latitude?: number; longitude?: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sharingLocation, setSharingLocation] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('');
  const watchRef = useRef<number | null>(null);

  const loadRequests = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/emergencies/requests');
      setRequests(res.data?.items || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
    return () => {
      if (watchRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchRef.current);
      }
    };
  }, []);

  const toggleAuthorisedLocation = async () => {
    setError('');
    if (sharingLocation) {
      if (watchRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchRef.current);
      }
      watchRef.current = null;
      setSharingLocation(false);
      setGpsStatus('Location sharing stopped.');
      await api.post('/logistics/responder-location/stop').catch(() => undefined);
      return;
    }

    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }

    setSharingLocation(true);
    watchRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const acc = Math.round(pos.coords.accuracy);
        try {
          await api.post('/logistics/responder-location', { latitude: lat, longitude: lng });
          setGpsStatus(`Sharing live GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)} (±${acc}m) · Updated ${new Date().toLocaleTimeString()}`);
        } catch (err) {
          setGpsStatus(`GPS acquired (${lat.toFixed(4)}, ${lng.toFixed(4)}), backend sync pending: ${extractErrorMessage(err)}`);
        }
      },
      (err) => {
        setError(err.message || 'Location permission denied.');
        setSharingLocation(false);
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
  };

  const acceptAssignment = async (id: string) => {
    try {
      await api.post(`/emergencies/requests/${id}/accept`);
      loadRequests();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const updateProgress = async (id: string, status: string) => {
    const note = window.prompt(`Optional update note for status "${status}":`) || undefined;
    try {
      await api.patch(`/emergencies/requests/${id}/status`, { status, note });
      loadRequests();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#2563EB]" />
            Emergency Responder Operations
          </h1>
          <p className="text-sm text-slate-600">
            Accept authorized SOS assignments, review affected locations, and update rescue progress.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleAuthorisedLocation}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition ${
              sharingLocation
                ? 'bg-[#16A34A] text-white'
                : 'bg-[#101B2D] text-white hover:bg-slate-800'
            }`}
          >
            <Crosshair className={`w-4 h-4 ${sharingLocation ? 'animate-pulse' : ''}`} />
            {sharingLocation ? 'Stop Location Sharing' : 'Start Live GPS Share'}
          </button>
          <button
            type="button"
            onClick={loadRequests}
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm font-medium flex items-center gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {gpsStatus && (
        <div className="mb-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-[#2563EB] font-medium">
          {gpsStatus}
        </div>
      )}

      {error && <div className="mb-4 p-3 rounded-lg bg-red-50 text-xs text-[#DC2626]">{error}</div>}

      <div className="space-y-4">
        {requests.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center border text-sm text-slate-500">
            No emergency requests found.
          </div>
        ) : (
          requests.map((r) => (
            <div key={r.id} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base">{r.category}</span>
                    <StatusBadge value={r.status} />
                    <span className="text-xs font-mono text-slate-400">ID: {r.id.slice(0, 8)}</span>
                  </div>
                  <p className="text-sm text-slate-700 mt-1.5">{r.description}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Region: {r.region || '—'} · Affected: {r.affected_people} ·
                    Coords: {r.latitude && r.longitude ? `${r.latitude.toFixed(4)}, ${r.longitude.toFixed(4)}` : 'Not shared'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {r.latitude != null && r.longitude != null && (
                    <a
                      href={buildDirectionsUrl(r.latitude, r.longitude)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[#101B2D] hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1"
                    >
                      <Navigation className="w-3.5 h-3.5" /> Go to Location
                    </a>
                  )}
                  {!r.assigned_responder_id && r.status !== 'Resolved' && (
                    <button
                      type="button"
                      onClick={() => acceptAssignment(r.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Accept Assignment
                    </button>
                  )}
                  <select
                    value={r.status}
                    onChange={(e) => updateProgress(r.id, e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border text-xs bg-white"
                  >
                    {['Submitted', 'Under Review', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Rejected'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
};
