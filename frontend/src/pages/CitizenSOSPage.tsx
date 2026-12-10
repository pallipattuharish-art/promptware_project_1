import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MapPin, Mic, RefreshCw, ShieldAlert, Home, Info, WifiOff } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { StatusBadge } from '../components/StatusBadge';
import { api, extractErrorMessage } from '../services/api';
import { EmergencyRequest, Shelter } from '../types';
import {
  enqueueOfflineSOS,
  getOfflineSOSQueue,
  QueuedSOSReport,
  removeQueuedSOS,
} from '../utils/offlineQueue';
import { useSettings } from '../contexts/SettingsContext';

const sosSchema = z.object({
  category: z.enum([
    'Flood',
    'Earthquake',
    'Cyclone',
    'Fire',
    'Landslide',
    'Medical Emergency',
    'Food Shortage',
    'Water Shortage',
    'Other',
  ]),
  affected_people: z.coerce.number().min(1, 'At least 1 person').max(100000),
  region: z.string().min(2, 'Region is required'),
  address: z.string().optional(),
  description: z.string().min(10, 'Please provide at least 10 characters describing the emergency'),
});

type SOSForm = z.infer<typeof sosSchema>;

const ASSISTANCE_OPTIONS = [
  'Rescue',
  'Food',
  'Drinking water',
  'Medical assistance',
  'Shelter',
  'Evacuation',
  'Other',
];

export const CitizenSOSPage: React.FC = () => {
  const { language, t } = useSettings();
  const [requests, setRequests] = useState<Array<EmergencyRequest & { assigned_responder_id?: string }>>([]);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [selectedSupplies, setSelectedSupplies] = useState<string[]>(['Rescue', 'Drinking water']);
  const [locationConsent, setLocationConsent] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [lastFailedPayload, setLastFailedPayload] = useState<any>(null);
  const [offlineQueue, setOfflineQueue] = useState<QueuedSOSReport[]>(getOfflineSOSQueue());
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<SOSForm>({
    resolver: zodResolver(sosSchema),
    defaultValues: { category: 'Flood', affected_people: 1 },
  });

  const loadData = async () => {
    try {
      const [reqRes, shRes] = await Promise.all([
        api.get('/emergencies/requests'),
        api.get('/emergencies/shelters'),
      ]);
      setRequests(reqRes.data?.items || []);
      setShelters(shRes.data?.items || []);
    } catch {
      // ignore if offline
    }
  };

  useEffect(() => {
    loadData();
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationConsent(true);
      },
      () => setErrorMsg('Location permission denied. Enter your region/address manually.')
    );
  };

  const startVoiceDescription = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const recognition = new SR();
    recognition.lang = language === 'te' ? 'te-IN' : 'en-IN';
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      const current = getValues('description') || '';
      setValue('description', current ? `${current} ${transcript}` : transcript, { shouldValidate: true });
    };
    recognition.start();
  };

  const toggleSupply = (item: string) => {
    setSelectedSupplies((prev) =>
      prev.includes(item) ? prev.filter((s) => s !== item) : [...prev, item]
    );
  };

  const submitPayload = async (payload: any) => {
    setErrorMsg('');
    setStatusMsg('');
    setLastFailedPayload(null);

    if (!navigator.onLine) {
      const queued = enqueueOfflineSOS(payload);
      setOfflineQueue(getOfflineSOSQueue());
      setStatusMsg(
        `Offline Mode: Report (${queued.localId}) saved locally in your browser queue. An offline web app cannot transmit an SOS without internet—sync it once connectivity returns.`
      );
      return;
    }

    try {
      const res = await api.post('/emergencies/requests', payload);
      const createdId = res.data?.item?.id;
      setStatusMsg(
        `SOS Request Confirmed! Request ID: ${createdId}. Your request is saved and visible to authorized responders (rescue is confirmed once a responder accepts the assignment).`
      );
      reset();
      loadData();
    } catch (err) {
      setLastFailedPayload(payload);
      setErrorMsg(`${extractErrorMessage(err)} — You can retry or queue offline.`);
    }
  };

  const onSubmit = async (values: SOSForm) => {
    await submitPayload({
      ...values,
      requested_supplies: selectedSupplies,
      location_consent: locationConsent,
      latitude: locationConsent ? coords?.lat : null,
      longitude: locationConsent ? coords?.lng : null,
    });
  };

  const syncOfflineItem = async (item: QueuedSOSReport) => {
    try {
      const res = await api.post('/emergencies/requests', item.payload);
      removeQueuedSOS(item.localId);
      setOfflineQueue(getOfflineSOSQueue());
      setStatusMsg(`Queued report synced! Official Request ID: ${res.data?.item?.id}`);
      loadData();
    } catch (err) {
      setErrorMsg(`Sync failed: ${extractErrorMessage(err)}`);
    }
  };

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#101B2D] flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-[#DC2626]" />
          {t('sosTitle')} & Shelters
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Submit a verified assistance request, track responder assignment, or call 112 for immediate life-threatening emergencies.
        </p>
      </div>

      {isOffline && (
        <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-center gap-2 font-medium">
          <WifiOff className="w-4 h-4 shrink-0" />
          You are offline. Prepared SOS reports will be queued locally and CANNOT reach responders until you reconnect and sync.
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-semibold mb-4">Emergency Assistance Form</h2>
          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626] flex flex-wrap items-center justify-between gap-2">
              <span>{errorMsg}</span>
              {lastFailedPayload && (
                <button
                  type="button"
                  onClick={() => submitPayload(lastFailedPayload)}
                  className="px-3 py-1 rounded bg-[#DC2626] text-white font-semibold flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Retry
                </button>
              )}
            </div>
          )}
          {statusMsg && <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#16A34A] font-medium">{statusMsg}</div>}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Emergency Type</label>
                <select {...register('category')} className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white">
                  {['Flood', 'Earthquake', 'Cyclone', 'Fire', 'Landslide', 'Medical Emergency', 'Food Shortage', 'Water Shortage', 'Other'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">People Affected</label>
                <input type="number" {...register('affected_people')} className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm" />
                {errors.affected_people && <p className="text-xs text-[#DC2626] mt-1">{errors.affected_people.message}</p>}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Region / District</label>
                <input {...register('region')} placeholder="e.g. Coastal Delta Region" className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm" />
                {errors.region && <p className="text-xs text-[#DC2626] mt-1">{errors.region.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Address / Landmark</label>
                <input {...register('address')} placeholder="Street or nearest landmark" className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm" />
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium mb-2">Required Assistance</span>
              <div className="flex flex-wrap gap-2">
                {ASSISTANCE_OPTIONS.map((item) => {
                  const active = selectedSupplies.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleSupply(item)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
                        active ? 'bg-[#2563EB] text-white border-[#2563EB]' : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium">Situation Details</label>
                <button
                  type="button"
                  onClick={startVoiceDescription}
                  className="text-xs text-[#2563EB] font-semibold flex items-center gap-1"
                >
                  <Mic className="w-3.5 h-3.5" /> Voice Input
                </button>
              </div>
              <textarea
                rows={3}
                {...register('description')}
                placeholder="Describe water level, injuries, blocked roads, or urgent medical needs..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              {errors.description && <p className="text-xs text-[#DC2626] mt-1">{errors.description.message}</p>}
            </div>

            <div className="p-3 rounded-lg bg-[#F5F7FA] border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={locationConsent}
                  onChange={(e) => setLocationConsent(e.target.checked)}
                />
                I consent to share GPS coordinates with authorized responders
                {coords && <span className="text-[#16A34A] font-medium">({coords.lat.toFixed(4)}, {coords.lng.toFixed(4)})</span>}
              </label>
              <button
                type="button"
                onClick={handleCaptureLocation}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-50"
              >
                <MapPin className="w-3.5 h-3.5 text-[#2563EB]" /> Detect GPS
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white font-extrabold text-base tracking-wide shadow-lg shadow-red-600/20 disabled:opacity-60 transition"
            >
              {isSubmitting ? 'Submitting SOS...' : t('submitSos')}
            </button>
          </form>
        </div>

        {/* Shelters & Instructions */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="font-semibold text-[#101B2D] flex items-center gap-2 mb-3">
              <Home className="w-4 h-4 text-[#2563EB]" /> Verified Shelters
            </h2>
            <div className="space-y-3">
              {shelters.length === 0 ? (
                <p className="text-xs text-slate-500">No shelters listed yet.</p>
              ) : (
                shelters.map((s) => (
                  <div key={s.id} className="p-3 rounded-lg bg-[#F5F7FA] border border-slate-200 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{s.name}</span>
                      <StatusBadge value={s.status} />
                    </div>
                    <p className="text-slate-600 mt-1">{s.address}</p>
                    <p className="text-slate-500 mt-1">
                      Occupancy: {s.current_occupancy} / {s.capacity}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-blue-50 rounded-xl border border-blue-200 p-5 text-xs text-slate-700 space-y-2">
            <h3 className="font-semibold text-[#101B2D] flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[#2563EB]" /> Emergency Contacts (India)
            </h3>
            <p className="font-bold text-[#DC2626] text-sm">112 — National Emergency Helpline</p>
            <p>• Move to higher ground during flood warnings.</p>
            <p>• Drop, Cover, and Hold On during earthquakes.</p>
          </div>
        </div>
      </div>

      {/* Offline Queue */}
      {offlineQueue.length > 0 && (
        <div className="mt-6 bg-amber-50 rounded-xl border border-amber-200 p-5">
          <h2 className="font-bold text-sm text-amber-900 mb-3">
            Pending Offline SOS Queue (Not Yet Transmitted to Responders)
          </h2>
          <div className="space-y-2">
            {offlineQueue.map((q) => (
              <div key={q.localId} className="p-3 rounded-lg bg-white border flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold">{q.payload.category}</span> — {q.payload.region} ({q.localId})
                </div>
                <button
                  type="button"
                  onClick={() => syncOfflineItem(q)}
                  className="px-3 py-1 rounded bg-[#2563EB] text-white font-semibold"
                >
                  Sync Now
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Citizen Request History */}
      <div className="mt-8 bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-semibold mb-4">Your Submitted SOS Requests</h2>
        {requests.length === 0 ? (
          <p className="text-sm text-slate-500">You have not submitted any SOS requests.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b">
                <tr>
                  <th className="py-2 pr-4">Request ID</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Region</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Responder</th>
                  <th className="py-2">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-4 font-mono text-xs">{r.id.slice(0, 8)}</td>
                    <td className="py-3 pr-4 font-medium">{r.category}</td>
                    <td className="py-3 pr-4 text-slate-600">{r.region || '—'}</td>
                    <td className="py-3 pr-4"><StatusBadge value={r.status} /></td>
                    <td className="py-3 pr-4 text-xs">{r.assigned_responder_id ? 'Assigned' : 'Pending'}</td>
                    <td className="py-3 text-xs text-slate-500">{new Date(r.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
