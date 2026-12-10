import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, MapPin, Navigation, Search } from 'lucide-react';
import { Emergency, Shelter, Vehicle } from '../types';

interface MapShelter extends Shelter {
  latitude?: number;
  longitude?: number;
}

export interface ResponderLocationMarker {
  responder_id: string;
  latitude: number;
  longitude: number;
  recorded_at: string;
  is_stale?: boolean;
  profiles?: { full_name?: string; email?: string; role?: string };
}

interface Props {
  emergencies?: Emergency[];
  shelters?: MapShelter[];
  vehicles?: Vehicle[];
  responders?: ResponderLocationMarker[];
  focusLocation?: { lat: number; lng: number; label?: string } | null;
  heightClass?: string;
}

export function buildDirectionsUrl(
  destLat: number,
  destLng: number,
  origin?: { lat: number; lng: number } | null
): string {
  const base = `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}`;
  return origin ? `${base}&origin=${origin.lat},${origin.lng}` : base;
}

const SEVERITY_COLORS: Record<string, string> = {
  critical: '#DC2626',
  high: '#F59E0B',
  medium: '#2563EB',
  low: '#16A34A',
};

const TILE_LAYERS = {
  street: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
  terrain: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap',
  },
};

export const DisasterMap: React.FC<Props> = ({
  emergencies = [],
  shelters = [],
  vehicles = [],
  responders = [],
  focusLocation = null,
  heightClass = 'h-96',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const layersRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const [mapStyle, setMapStyle] = useState<'street' | 'satellite' | 'terrain'>('street');
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [trackingLive, setTrackingLive] = useState(false);
  const [userPos, setUserPos] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [gpsError, setGpsError] = useState('');
  const [showEmergencies, setShowEmergencies] = useState(true);
  const [showShelters, setShowShelters] = useState(true);
  const [showVehicles, setShowVehicles] = useState(true);
  const [showResponders, setShowResponders] = useState(true);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const firstCoord =
      emergencies.find((e) => e.latitude && e.longitude) ||
      shelters.find((s) => s.latitude && s.longitude) ||
      vehicles.find((v) => v.latitude && v.longitude);

    const initialCenter: [number, number] =
      firstCoord && firstCoord.latitude && firstCoord.longitude
        ? [firstCoord.latitude, firstCoord.longitude]
        : [16.5062, 80.6480];

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 7,
      scrollWheelZoom: true,
    });

    tileRef.current = L.tileLayer(TILE_LAYERS.street.url, {
      attribution: TILE_LAYERS.street.attribution,
      maxZoom: 19,
    }).addTo(map);

    layersRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch Street / Satellite / Terrain tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) {
      map.removeLayer(tileRef.current);
    }
    const cfg = TILE_LAYERS[mapStyle];
    tileRef.current = L.tileLayer(cfg.url, { attribution: cfg.attribution, maxZoom: 19 }).addTo(map);
  }, [mapStyle]);

  // Plot all operational markers
  useEffect(() => {
    const group = layersRef.current;
    const map = mapRef.current;
    if (!group || !map) return;

    group.clearLayers();
    const bounds: L.LatLngExpression[] = [];

    if (showEmergencies) {
      emergencies
        .filter((em) => !severityFilter || em.severity === severityFilter)
        .forEach((em) => {
          if (em.latitude == null || em.longitude == null) return;
          const color = SEVERITY_COLORS[em.severity] || '#DC2626';
          const marker = L.circleMarker([em.latitude, em.longitude], {
            radius: em.severity === 'critical' ? 11 : 8,
            color: '#FFFFFF',
            weight: 2,
            fillColor: color,
            fillOpacity: 0.9,
          });
          const navUrl = buildDirectionsUrl(em.latitude, em.longitude, userPos);
          marker.bindPopup(
            `<div style="font-size:12px;">
              <strong>${em.title}</strong><br/>
              <span>Category: ${em.category} · Severity: <b>${em.severity.toUpperCase()}</b></span><br/>
              <span>Affected: ${em.affected_people} · Region: ${em.region}</span>
              ${em.is_simulated ? '<br/><em style="color:#B45309;">[SIMULATED DEMO DATA]</em>' : ''}
              <br/><a href="${navUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;padding:4px 8px;background:#2563EB;color:#fff;border-radius:6px;text-decoration:none;font-weight:600;">Go to Location ↗</a>
            </div>`
          );
          marker.addTo(group);
          bounds.push([em.latitude, em.longitude]);
        });
    }

    if (showShelters) {
      shelters.forEach((s) => {
        if (s.latitude == null || s.longitude == null) return;
        const marker = L.circleMarker([s.latitude, s.longitude], {
          radius: 8,
          color: '#FFFFFF',
          weight: 2,
          fillColor: '#16A34A',
          fillOpacity: 0.9,
        });
        const avail = Math.max(0, s.capacity - s.current_occupancy);
        const navUrl = buildDirectionsUrl(s.latitude, s.longitude, userPos);
        marker.bindPopup(
          `<div style="font-size:12px;">
            <strong>Shelter: ${s.name}</strong><br/>
            <span>Available Capacity: <b>${avail}</b> / ${s.capacity}</span><br/>
            <span>${s.address}</span>
            <br/><a href="${navUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;padding:4px 8px;background:#16A34A;color:#fff;border-radius:6px;text-decoration:none;font-weight:600;">Go to Shelter ↗</a>
          </div>`
        );
        marker.addTo(group);
        bounds.push([s.latitude, s.longitude]);
      });
    }

    if (showVehicles) {
      vehicles.forEach((v) => {
        if (v.latitude == null || v.longitude == null) return;
        const marker = L.circleMarker([v.latitude, v.longitude], {
          radius: 7,
          color: '#FFFFFF',
          weight: 2,
          fillColor: '#101B2D',
          fillOpacity: 0.95,
        });
        const navUrl = buildDirectionsUrl(v.latitude, v.longitude, userPos);
        marker.bindPopup(
          `<div style="font-size:12px;">
            <strong>Vehicle: ${v.registration_number} (${v.vehicle_type})</strong><br/>
            <span>Status: ${v.status} · Driver: ${v.driver_name}</span><br/>
            <span>Last Recorded: ${v.last_location_at ? new Date(v.last_location_at).toLocaleString() : 'N/A'}</span>
            <br/><a href="${navUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;padding:4px 8px;background:#101B2D;color:#fff;border-radius:6px;text-decoration:none;font-weight:600;">Go to Vehicle ↗</a>
          </div>`
        );
        marker.addTo(group);
        bounds.push([v.latitude, v.longitude]);
      });
    }

    if (showResponders) {
      responders.forEach((r) => {
        const marker = L.circleMarker([r.latitude, r.longitude], {
          radius: 7,
          color: '#FFFFFF',
          weight: 2,
          fillColor: r.is_stale ? '#F59E0B' : '#7C3AED',
          fillOpacity: 0.95,
        });
        const name = r.profiles?.full_name || r.profiles?.email || 'Authorized Responder';
        marker.bindPopup(
          `<div style="font-size:12px;">
            <strong>${name}</strong><br/>
            <span>Updated: ${new Date(r.recorded_at).toLocaleString()}</span><br/>
            ${r.is_stale ? '<em style="color:#B45309;">Stale Location (>10m old)</em>' : '<span style="color:#16A34A;">Active Share</span>'}
          </div>`
        );
        marker.addTo(group);
        bounds.push([r.latitude, r.longitude]);
      });
    }

    if (bounds.length > 0 && !userPos && !focusLocation) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [40, 40], maxZoom: 12 });
    }
  }, [emergencies, shelters, vehicles, responders, showEmergencies, showShelters, showVehicles, showResponders, severityFilter, userPos, focusLocation]);

  useEffect(() => {
    if (!focusLocation || !mapRef.current) return;
    mapRef.current.flyTo([focusLocation.lat, focusLocation.lng], 14, { animate: true });
  }, [focusLocation]);

  useEffect(() => {
    const userGroup = userLayerRef.current;
    if (!userGroup) return;
    userGroup.clearLayers();
    if (!userPos) return;

    L.circle([userPos.lat, userPos.lng], {
      radius: Math.min(userPos.accuracy, 500),
      color: '#2563EB',
      fillColor: '#2563EB',
      fillOpacity: 0.12,
      weight: 1,
    }).addTo(userGroup);

    L.circleMarker([userPos.lat, userPos.lng], {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#2563EB',
      fillOpacity: 1,
    })
      .bindPopup(
        `<div style="font-size:12px;">
          <strong>Your Live GPS Location</strong><br/>
          <span>${userPos.lat.toFixed(5)}, ${userPos.lng.toFixed(5)}</span><br/>
          <span>Accuracy: ±${Math.round(userPos.accuracy)}m</span>
        </div>`
      )
      .addTo(userGroup);
  }, [userPos]);

  const toggleLiveTracking = () => {
    setGpsError('');
    if (trackingLive) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      watchIdRef.current = null;
      setTrackingLive(false);
      return;
    }

    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }

    setTrackingLive(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const next = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        setUserPos(next);
        mapRef.current?.setView([next.lat, next.lng], 13, { animate: true });
      },
      (err) => {
        setGpsError(err.message || 'Location permission denied.');
        setTrackingLive(false);
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
  };

  const handleLocationSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || !mapRef.current) return;
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1`
      );
      const data = await resp.json();
      if (Array.isArray(data) && data[0]) {
        mapRef.current.flyTo([Number(data[0].lat), Number(data[0].lon)], 12, { animate: true });
      }
    } catch {
      // ignore offline search
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
      <div className="px-4 py-3 border-b border-slate-200 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#2563EB]" />
            <h3 className="font-semibold text-[#101B2D] text-sm sm:text-base">
              Live Interactive Disaster Map
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(['street', 'satellite', 'terrain'] as const).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setMapStyle(style)}
                className={`px-2.5 py-1 rounded-lg border font-semibold capitalize ${
                  mapStyle === style ? 'bg-[#101B2D] text-white border-[#101B2D]' : 'bg-white text-slate-600'
                }`}
              >
                {style}
              </button>
            ))}

            <button
              type="button"
              onClick={toggleLiveTracking}
              className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 transition ${
                trackingLive
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[#F5F7FA] hover:bg-slate-200 text-[#101B2D] border border-slate-300'
              }`}
            >
              <Crosshair className={`w-3.5 h-3.5 ${trackingLive ? 'animate-pulse' : ''}`} />
              {trackingLive ? 'Live GPS Active' : 'Track My Location'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <form onSubmit={handleLocationSearch} className="flex items-center gap-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search city or region..."
                className="pl-8 pr-2.5 py-1 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <button type="submit" className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-medium">
              Go
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              aria-label="Map Severity Filter"
              className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs"
            >
              <option value="">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <button
              type="button"
              onClick={() => setShowEmergencies((v) => !v)}
              className={`px-2 py-1 rounded-full border font-medium ${showEmergencies ? 'bg-red-50 border-red-200 text-[#DC2626]' : 'bg-slate-50 text-slate-500'}`}
            >
              Incidents ({emergencies.length})
            </button>
            <button
              type="button"
              onClick={() => setShowShelters((v) => !v)}
              className={`px-2 py-1 rounded-full border font-medium ${showShelters ? 'bg-emerald-50 border-emerald-200 text-[#16A34A]' : 'bg-slate-50 text-slate-500'}`}
            >
              Shelters ({shelters.length})
            </button>
            <button
              type="button"
              onClick={() => setShowVehicles((v) => !v)}
              className={`px-2 py-1 rounded-full border font-medium ${showVehicles ? 'bg-slate-100 border-slate-300 text-[#101B2D]' : 'bg-slate-50 text-slate-500'}`}
            >
              Vehicles ({vehicles.length})
            </button>
            <button
              type="button"
              onClick={() => setShowResponders((v) => !v)}
              className={`px-2 py-1 rounded-full border font-medium ${showResponders ? 'bg-purple-50 border-purple-200 text-purple-700' : 'bg-slate-50 text-slate-500'}`}
            >
              Responders ({responders.length})
            </button>
          </div>
        </div>
      </div>

      {gpsError && (
        <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900">
          GPS Notice: {gpsError}
        </div>
      )}

      {userPos && (
        <div className="px-4 py-1.5 bg-blue-50 border-b border-blue-100 text-xs text-[#2563EB] flex items-center gap-2 font-medium">
          <Navigation className="w-3.5 h-3.5" />
          Live GPS: {userPos.lat.toFixed(5)}, {userPos.lng.toFixed(5)} (±{Math.round(userPos.accuracy)}m)
        </div>
      )}

      <div ref={containerRef} className={`w-full ${heightClass} z-0`} />

      <div className="px-4 py-2 bg-[#F5F7FA] border-t border-slate-200 flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" /> Critical Incident</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" /> Verified Shelter</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#101B2D]" /> Relief Vehicle</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-purple-600" /> Authorized Responder</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" /> Your Live GPS</span>
      </div>
    </div>
  );
};
