import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Home, MapPin, Navigation, Phone } from 'lucide-react';
import { DisasterMap, buildDirectionsUrl } from '../components/DisasterMap';
import { api } from '../services/api';
import { Shelter } from '../types';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const SheltersPage: React.FC = () => {
  const [shelters, setShelters] = useState<Array<Shelter & { latitude?: number; longitude?: number; updated_at?: string }>>([]);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [focusLocation, setFocusLocation] = useState<{ lat: number; lng: number; label?: string } | null>(null);
  const [regionFilter, setRegionFilter] = useState('');

  useEffect(() => {
    api
      .get('/emergencies/shelters', { params: { region: regionFilter || undefined } })
      .then((res) => setShelters(res.data?.items || []))
      .catch(() => setShelters([]));
  }, [regionFilter]);

  const detectLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#101B2D]">
      <header className="bg-[#101B2D] text-white px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="font-bold text-sm">← EMERGENCY MANAGEMENT</Link>
        <div className="flex items-center gap-3">
          <Link to="/safety-guide" className="text-xs font-semibold text-blue-300 hover:underline">
            Safety Guidance
          </Link>
          <Link to="/signin" className="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-xs font-semibold text-white">
            Sign In
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Home className="w-6 h-6 text-[#2563EB]" /> Verified Emergency Shelters
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Only verified database shelter records are displayed. Availability reflects the last recorded verification.
            </p>
          </div>
          <button
            type="button"
            onClick={detectLocation}
            className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold flex items-center gap-1.5"
          >
            <MapPin className="w-4 h-4 text-[#2563EB]" /> Calculate Distance from Me
          </button>
        </div>

        <input
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          placeholder="Filter by region..."
          className="mb-6 w-full sm:w-80 px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
        />

        <div className="mb-6">
          <DisasterMap shelters={shelters} focusLocation={focusLocation} heightClass="h-80" />
        </div>

        {shelters.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center border text-sm text-slate-500">
            No verified shelters found for this filter.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {shelters.map((s) => {
              const dist =
                userCoords && s.latitude && s.longitude
                  ? haversineKm(userCoords.lat, userCoords.lng, s.latitude, s.longitude).toFixed(1)
                  : null;
              const avail = Math.max(0, s.capacity - s.current_occupancy);
              return (
                <div key={s.id} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-bold text-base">{s.name}</h2>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-[#16A34A]">
                      {avail} spots open
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{s.address} ({s.region})</p>
                  {dist && <p className="text-xs font-semibold text-[#2563EB]">~{dist} km from your location</p>}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(s.facilities || []).map((f) => (
                      <span key={f} className="px-2 py-0.5 rounded bg-[#F5F7FA] border text-[11px]">
                        {f}
                      </span>
                    ))}
                  </div>
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-t">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> {s.contact_phone || 'Not listed'}
                    </span>
                    {s.latitude != null && s.longitude != null && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setFocusLocation({ lat: s.latitude!, lng: s.longitude!, label: s.name });
                            window.scrollTo({ top: 140, behavior: 'smooth' });
                          }}
                          className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[#101B2D] font-semibold"
                        >
                          Show on Map
                        </button>
                        <a
                          href={buildDirectionsUrl(s.latitude, s.longitude, userCoords)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded bg-[#2563EB] hover:bg-blue-700 text-white font-semibold flex items-center gap-1"
                        >
                          <Navigation className="w-3 h-3" /> Go to Location
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
