import React from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';

const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';

const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY';

interface VillageStats {
  villageName: string;
  latitude: number;
  longitude: number;
  overallRiskScore: number;
}

interface VillageMapProps {
  villages: VillageStats[];
  selectedVillage: string;
  onSelectVillage: (villageName: string) => void;
}

function MapUpdater({ center, zoom }: { center: [number, number], zoom: number }) {
  const map = useMap();
  React.useEffect(() => {
    map.setView(center, zoom);
    // Fix leaflet grey rendering bug by invalidating size after mount
    setTimeout(() => {
      map.invalidateSize();
    }, 250);
  }, [center, zoom, map]);
  return null;
}

export function VillageMap({ villages, selectedVillage, onSelectVillage }: VillageMapProps) {
  // Calculate center based on villages
  const centerLat = villages.reduce((sum, v) => sum + v.latitude, 0) / (villages.length || 1);
  const centerLng = villages.reduce((sum, v) => sum + v.longitude, 0) / (villages.length || 1);

  return (
    <div className="w-full h-[400px] rounded-[24px] overflow-hidden bg-black relative z-10">
      <MapContainer 
        center={[centerLat, centerLng]} 
        zoom={11} 
        style={{ width: '100%', height: '100%' }}
        attributionControl={false}
      >
        <MapUpdater center={[centerLat, centerLng]} zoom={11} />
        <TileLayer
          url={hasValidKey 
            ? `https://maps.geoapify.com/v1/tile/dark-matter/{z}/{x}/{y}.png?apiKey=${API_KEY}` 
            : `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png`
          }
          attribution={hasValidKey 
            ? '&copy; <a href="https://www.geoapify.com/">Geoapify</a> | <a href="https://openstreetmap.org">OpenStreetMap</a>' 
            : '&copy; <a href="https://carto.com/">CARTO</a> | &copy; <a href="https://openstreetmap.org">OpenStreetMap</a>'
          }
        />
        {villages.map((vil) => {
          const isSelected = selectedVillage === vil.villageName;
          
          const colorHex = vil.overallRiskScore > 75 
            ? '#f43f5e' // rose-500
            : vil.overallRiskScore > 50 
              ? '#f59e0b' // amber-500
              : '#10b981'; // emerald-500

          return (
            <CircleMarker
              key={vil.villageName}
              center={[vil.latitude, vil.longitude]}
              pathOptions={{
                color: colorHex,
                fillColor: colorHex,
                fillOpacity: isSelected ? 0.8 : 0.4,
                weight: isSelected ? 3 : 1
              }}
              radius={isSelected ? 12 : 8}
              eventHandlers={{
                click: () => onSelectVillage(vil.villageName),
              }}
            >
              <Popup className="bg-black/80 font-mono text-white text-[10px]">
                <div className="font-bold mb-1">{vil.villageName}</div>
                <div>Risk: {vil.overallRiskScore}</div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
