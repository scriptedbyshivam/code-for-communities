import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Layers, 
  Trash2, 
  CheckCircle2, 
  Settings, 
  Locate,
  Map as MapIcon,
  Trash,
  Sparkles,
  Globe
} from 'lucide-react';
import { useTranslation } from '../context/LocalizationContext';
import { MapContainer, TileLayer, Marker, Polygon, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';

const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';

const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY';

interface GeoPoint {
  lat: number;
  lng: number;
}

interface InternalGeoPoint extends GeoPoint {
  id: string;
}

interface FarmMapProps {
  initialBoundary: GeoPoint[];
  onSaveBoundary: (boundary: GeoPoint[]) => void;
  defaultLat?: number;
  defaultLng?: number;
}

// Helper to make map fill parent
function MapUpdater({ center, zoom }: { center: [number, number], zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
    // Fix leaflet grey rendering bug by invalidating size after mount
    setTimeout(() => {
      map.invalidateSize();
    }, 250);
  }, [center, zoom, map]);
  return null;
}

// Handle clicks to add polygon points
function MapEvents({ onMapClick }: { onMapClick: (pt: GeoPoint) => void }) {
  useMapEvents({
    click(e) {
      if (e.originalEvent && e.originalEvent.target) {
        const target = e.originalEvent.target as HTMLElement;
        if (
          target.closest('.leaflet-marker-icon') || 
          target.closest('.custom-leaflet-icon') || 
          target.closest('.leaflet-popup') || 
          target.closest('button') ||
          target.closest('.leaflet-interactive')
        ) {
          return;
        }
      }
      onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

// Custom icon for markers
const iconCache: Record<number, L.DivIcon> = {};

const createCustomIcon = (index: number) => {
  if (!iconCache[index]) {
    iconCache[index] = L.divIcon({
      html: `<div class="w-6 h-6 bg-brand-accent text-black font-mono font-black text-[10px] rounded-full flex items-center justify-center border-2 border-black shadow-lg cursor-grab hover:scale-110 transition-transform">${index + 1}</div>`,
      className: 'custom-leaflet-icon',
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    });
  }
  return iconCache[index];
};

interface DraggableMarkerProps {
  key?: any;
  pt: InternalGeoPoint;
  idx: number;
  onDragEnd: (idx: number, e: any) => void;
  onClick: (idx: number) => void;
  icon: L.DivIcon;
}

function DraggableMarker({ pt, idx, onDragEnd, onClick, icon }: DraggableMarkerProps) {
  const markerRef = useRef<L.Marker>(null);
  
  const eventHandlers = useMemo(() => ({
    dragend(e: any) {
      onDragEnd(idx, e);
    },
    click() {
      onClick(idx);
    }
  }), [idx, onDragEnd, onClick]);

  return (
    <Marker
      ref={markerRef}
      position={[pt.lat, pt.lng]}
      draggable={true}
      eventHandlers={eventHandlers}
      icon={icon}
    />
  );
}

export function FarmMap({ 
  initialBoundary, 
  onSaveBoundary,
  defaultLat = 20.5937,
  defaultLng = 78.9629
}: FarmMapProps) {
  const { t } = useTranslation();
  const [boundary, setBoundary] = useState<InternalGeoPoint[]>([]);
  const [toastMessage, setToastMessage] = useState<{type: 'success' | 'error' | 'info', text: string} | null>(null);
  const [mapType, setMapType] = useState<'roadmap' | 'satellite' | 'hybrid' | 'terrain'>('roadmap');
  const [mapCenter, setMapCenter] = useState<[number, number]>([defaultLat, defaultLng]);
  const [satelliteStatus, setSatelliteStatus] = useState<{ active: boolean, provider: string, details?: string }>({
    active: false,
    provider: 'Checking...',
  });

  useEffect(() => {
    fetch('/api/satellite/status')
      .then(res => res.json())
      .then(data => {
        setSatelliteStatus({
          active: data.active,
          provider: data.provider,
          details: data.details,
        });
      })
      .catch(() => {
        setSatelliteStatus({
          active: false,
          provider: 'Esri World Imagery',
        });
      });
  }, []);

  useEffect(() => {
    if (initialBoundary) {
      setBoundary(prev => {
        return initialBoundary.map((pt, idx) => {
          const existing = prev[idx];
          return {
            ...pt,
            id: existing ? existing.id : `vertex-${idx}-${Date.now()}-${Math.random()}`
          };
        });
      });

      if (initialBoundary.length > 0) {
        setMapCenter([initialBoundary[0].lat, initialBoundary[0].lng]);
      } else {
        setMapCenter([defaultLat, defaultLng]);
      }
    }
  }, [initialBoundary, defaultLat, defaultLng]);

  const triggerToast = (type: 'success' | 'error' | 'info', text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleMapClick = useCallback((pt: GeoPoint) => {
    if (boundary.length >= 10) {
      triggerToast('error', 'Maximum 10 vertices allowed');
      return;
    }
    const newPt: InternalGeoPoint = {
      ...pt,
      id: `vertex-${boundary.length}-${Date.now()}-${Math.random()}`
    };
    setTimeout(() => {
      setBoundary(prev => [...prev, newPt]);
    }, 100);
  }, [boundary.length]);

  const handleMarkerDragEnd = (idx: number, e: any) => {
    const latLng = e.target.getLatLng();
    setTimeout(() => {
      setBoundary(prev => {
        const next = [...prev];
        if (next[idx]) {
          next[idx] = { 
            ...next[idx], 
            lat: latLng.lat, 
            lng: latLng.lng 
          };
        }
        return next;
      });
    }, 100);
  };

  const deleteVertex = (idx: number) => {
    setTimeout(() => {
      setBoundary(prev => prev.filter((_, i) => i !== idx));
      triggerToast('info', `Removed Vertex ${idx + 1}`);
    }, 100);
  };

  const handleSaveGMap = () => {
    if (boundary.length < 3) return;
    onSaveBoundary(boundary.map(({ lat, lng }) => ({ lat, lng })));
    triggerToast('success', 'Geographic boundaries synchronized successfully.');
  };

  const calculateGeographicArea = (points: GeoPoint[]) => {
    if (points.length < 3) return 0;
    // VERY rough approximation for display purposes
    // In a real app, use spherical geometry library like turf.js
    let area = 0;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const p1 = points[i];
      const p2 = points[j];
      area += (p2.lng * 111000 + p1.lng * 111000) * (p1.lat * 111000 - p2.lat * 111000);
    }
    area = Math.abs(area / 2);
    const acreage = area * 0.000247105;
    return acreage > 0 ? parseFloat(acreage.toFixed(2)) : 0;
  };

  const handleLiveGPSLocate = () => {
    if (!navigator.geolocation) {
      triggerToast('error', 'Geolocation is not supported by your browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const newPt: InternalGeoPoint = {
          lat: latitude,
          lng: longitude,
          id: `vertex-gps-${Date.now()}-${Math.random()}`
        };
        setTimeout(() => {
          setBoundary(prev => [...prev, newPt]);
          setMapCenter([latitude, longitude]);
          triggerToast('success', 'GPS Location added');
        }, 100);
      },
      (err) => {
        triggerToast('error', 'Unable to retrieve location');
      }
    );
  };

  const getTileUrl = () => {
    // If Satellite/Hybrid is selected, proxy requests to Planet basemaps (or Esri fallback) via backend
    if (mapType === 'satellite' || mapType === 'hybrid') {
      return `/api/satellite/tile/{z}/{x}/{y}`;
    }

    if (!hasValidKey) {
      switch (mapType) {
        case 'terrain':
          return `https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png`;
        case 'roadmap':
        default:
          return `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png`;
      }
    }
    // Geoapify map types
    switch (mapType) {
      case 'terrain':
        return `https://maps.geoapify.com/v1/tile/terrain/{z}/{x}/{y}.png?apiKey=${API_KEY}`;
      case 'roadmap':
      default:
        return `https://maps.geoapify.com/v1/tile/dark-matter/{z}/{x}/{y}.png?apiKey=${API_KEY}`;
    }
  };

  const centerLat = mapCenter[0];
  const centerLng = mapCenter[1];

  return (
    <div className="flex flex-col gap-4 relative z-10">
      {/* Top Header / Mode Switcher */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-[#0a0a0c] p-4 border border-brand-ink/10 rounded-2xl relative overflow-hidden">
        <div>
          <h4 className="font-mono text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-brand-accent animate-pulse" />
            {hasValidKey ? t('farm.standard_vector') : t('farm.sandbox')}
          </h4>
          <p className="text-[10px] font-mono text-white/70 uppercase tracking-wide mt-1">
            {hasValidKey 
              ? 'Real-time GPS nodes tracing actual satellite canopy grids. Drag pins to reshape.'
              : t('farm.draw_plot_desc')}
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {/* Map Type Dropdown */}
          <select 
            value={mapType}
            onChange={(e) => setMapType(e.target.value as any)}
            className="bg-black border border-brand-ink/15 text-[10px] font-mono font-bold text-white px-3 py-1.5 rounded-lg outline-none focus:border-brand-accent"
          >
            <option value="roadmap">{t('farm.standard_vector')}</option>
            <option value="satellite">{t('farm.pure_satellite')}</option>
            <option value="terrain">{t('farm.terrain')}</option>
          </select>
          {/* Live GPS Button */}
          <button 
            onClick={() => handleLiveGPSLocate()}
            className="bg-[#121214] hover:bg-brand-accent hover:text-black border border-white/5 p-2 rounded-lg text-white transition-all flex items-center gap-1 text-[10px] font-mono font-bold uppercase cursor-pointer"
            title="Use Device GPS Receiver"
          >
            <Locate className="w-3.5 h-3.5 text-brand-accent hover:text-black" />
            {t('farm.live_gps')}
          </button>
        </div>
      </div>

      {/* Floating Status Toast inside map */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-24 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl shadow-xl font-mono text-[10px] font-bold uppercase border flex items-center gap-2 backdrop-blur-md ${
              toastMessage.type === 'success' 
                ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/20' 
                : toastMessage.type === 'error'
                ? 'bg-rose-950/90 text-rose-300 border-rose-500/20'
                : 'bg-black/90 text-brand-accent border-brand-accent/20'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-brand-accent" />
            {toastMessage.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Map Board Wrapper */}
      <div className="relative w-full h-[400px] sm:h-[500px] rounded-3xl overflow-hidden border border-brand-ink/10 bg-black">
        
        <div className="w-full h-full relative z-0">
          <MapContainer 
            center={[centerLat, centerLng]} 
            zoom={17} 
            style={{ width: '100%', height: '100%', zIndex: 0 }}
            attributionControl={false}
          >
            <MapUpdater center={[centerLat, centerLng]} zoom={17} />
            <MapEvents onMapClick={handleMapClick} />
            <TileLayer
              url={getTileUrl()}
              attribution={hasValidKey 
                ? '&copy; <a href="https://www.geoapify.com/">Geoapify</a> | <a href="https://openstreetmap.org">OpenStreetMap</a>'
                : '&copy; <a href="https://carto.com/">CARTO</a> | &copy; <a href="https://server.arcgisonline.com/">Esri World Imagery</a>'
              }
            />
            
            {boundary.length > 2 && (
              <Polygon 
                positions={boundary.map(pt => [pt.lat, pt.lng])} 
                pathOptions={{ color: '#00ff7f', fillColor: '#00ff7f', fillOpacity: 0.2, weight: 3 }}
              />
            )}

            {boundary.length > 0 && boundary.length <= 2 && (
              <Polygon 
                positions={boundary.map(pt => [pt.lat, pt.lng])} 
                pathOptions={{ color: '#00ff7f', weight: 3, dashArray: '4, 4' }}
              />
            )}

            {boundary.map((pt, idx) => (
              <DraggableMarker
                key={pt.id}
                pt={pt}
                idx={idx}
                onDragEnd={handleMarkerDragEnd}
                onClick={deleteVertex}
                icon={createCustomIcon(idx)}
              />
            ))}
          </MapContainer>
          
          {/* Reset / Action Buttons overlaid on Maps */}
          <div className="absolute bottom-4 left-4 z-20 flex flex-wrap gap-2">
            <button 
              onClick={() => { setBoundary([]); triggerToast('info', 'Cleared all points'); }}
              className="bg-black hover:bg-rose-950/20 text-brand-ink hover:text-rose-400 border border-brand-ink/15 px-4 py-2.5 rounded-xl text-[10px] font-mono font-bold uppercase tracking-wider shadow-md flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> {t('farm.clear')}
            </button>
            <button 
              onClick={handleSaveGMap}
              disabled={boundary.length < 3}
              className={`px-5 py-2.5 rounded-xl text-[10px] font-mono font-bold uppercase tracking-wider shadow-md flex items-center gap-1.5 transition-all cursor-pointer ${
                boundary.length >= 3 
                  ? 'bg-brand-accent text-black hover:bg-white' 
                  : 'bg-[#121214]/60 text-white/55 border border-brand-ink/5 cursor-not-allowed'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> {t('farm.save_gps')} ({calculateGeographicArea(boundary)} ac)
            </button>
          </div>

          <div className="absolute top-4 right-4 z-20 bg-[#0a0a0c]/95 backdrop-blur-md border border-brand-accent/25 px-3 py-1.5 rounded-xl shadow-lg flex items-center gap-2 select-none" title={satelliteStatus.details || 'Imagery feed details'}>
            <span className="relative flex h-2 w-2">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${satelliteStatus.active ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${satelliteStatus.active ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
            </span>
            <span className="text-[9px] font-mono font-bold text-brand-accent uppercase tracking-wider flex items-center gap-1.5">
              <Globe className={`w-3 h-3 ${satelliteStatus.active ? 'animate-spin text-emerald-400' : 'text-brand-accent'}`} style={{ animationDuration: satelliteStatus.active ? '12s' : '0s' }} />
              {satelliteStatus.provider}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
