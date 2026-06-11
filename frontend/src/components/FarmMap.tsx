'use client';
import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import type { Farm } from '@/lib/types';
import { MapPin, Plus, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface FarmMapProps {
  farms: Farm[];
  selectedFarm?: Farm | null;
  onFarmClick?: (farm: Farm) => void;
  onAddFarm?: (lat: number, lng: number) => void;
  addingMode?: boolean;
  height?: string;
}

export function FarmMap({
  farms,
  selectedFarm,
  onFarmClick,
  onAddFarm,
  addingMode = false,
  height = '500px',
}: FarmMapProps) {
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [mapReady, setMapReady] = useState(false);
  const [clicking, setClicking] = useState(false);
  const markersRef = useRef<any[]>([]);
  const clickMarkerRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Dynamically import Leaflet (SSR-safe)
    const initMap = async () => {
      const L = (await import('leaflet')).default;

      if (mapRef.current || !mapContainerRef.current) return;

      // Fix default icon paths
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      // Default to Thailand if no farms
      const defaultLat = farms[0]?.lat || 18.7883;
      const defaultLng = farms[0]?.lng || 98.9853;

      const map = L.map(mapContainerRef.current, {
        center: [defaultLat, defaultLng],
        zoom: 11,
        zoomControl: true,
      });

      // OpenStreetMap dark-ish tiles
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      mapRef.current = map;
      setMapReady(true);

      // Click handler for adding farms
      map.on('click', (e: any) => {
        if (!addingMode) return;
        const { lat, lng } = e.latlng;

        // Show temp marker
        if (clickMarkerRef.current) {
          clickMarkerRef.current.remove();
        }

        const tempIcon = L.divIcon({
          html: `<div class="w-8 h-8 bg-sky-500 border-4 border-white rounded-full shadow-lg shadow-sky-500/50 animate-pulse flex items-center justify-center">
            <div class="w-2 h-2 bg-white rounded-full"></div>
          </div>`,
          className: '',
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        clickMarkerRef.current = L.marker([lat, lng], { icon: tempIcon }).addTo(map);
        onAddFarm?.(lat, lng);
      });
    };

    initMap();

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        setMapReady(false);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update markers when farms change
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;

    const updateMarkers = async () => {
      const L = (await import('leaflet')).default;
      const map = mapRef.current;

      // Clear existing markers
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      // Add farm markers
      farms.forEach((farm) => {
        const isSelected = selectedFarm?.id === farm.id;

        const icon = L.divIcon({
          html: `<div class="relative group" title="${farm.name}">
            <div class="w-10 h-10 ${isSelected ? 'bg-sky-500 shadow-sky-500/60' : 'bg-indigo-600 shadow-indigo-500/40'} border-3 border-white rounded-full shadow-lg flex items-center justify-center transition-all">
              <svg class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
              </svg>
            </div>
            ${isSelected ? '<div class="absolute -inset-2 bg-sky-500/20 rounded-full animate-ping"></div>' : ''}
          </div>`,
          className: '',
          iconSize: [40, 40],
          iconAnchor: [20, 20],
        });

        const marker = L.marker([farm.lat, farm.lng], { icon })
          .addTo(map)
          .bindPopup(
            `<div class="p-2">
              <p class="font-semibold text-white">${farm.name}</p>
              <p class="text-slate-400 text-xs mt-0.5">📍 ${farm.lat.toFixed(4)}, ${farm.lng.toFixed(4)}</p>
              ${farm.elevation ? `<p class="text-slate-400 text-xs">🏔️ ${farm.elevation}m elevation</p>` : ''}
            </div>`,
          );

        marker.on('click', () => onFarmClick?.(farm));
        markersRef.current.push(marker);
      });

      // Center on selected farm
      if (selectedFarm) {
        map.setView([selectedFarm.lat, selectedFarm.lng], 13, { animate: true });
      } else if (farms.length > 0 && farms.length === 1) {
        map.setView([farms[0].lat, farms[0].lng], 12, { animate: true });
      }
    };

    updateMarkers();
  }, [farms, selectedFarm, mapReady, onFarmClick]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-700/50" style={{ height }}>
      {/* Adding mode overlay hint */}
      {addingMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] bg-sky-500 text-white text-sm font-medium px-4 py-2 rounded-full shadow-lg flex items-center gap-2 animate-fade-in">
          <Plus className="w-4 h-4" />
          Click on the map to pin your farm
        </div>
      )}

      {/* Map container */}
      <div ref={mapContainerRef} style={{ height: '100%', width: '100%' }} />

      {!mapReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
          <div className="flex items-center gap-3 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Loading map...</span>
          </div>
        </div>
      )}

      {/* Farm count badge */}
      {farms.length > 0 && (
        <div className="absolute bottom-3 right-3 z-[1000] bg-slate-900/90 border border-slate-700 rounded-lg px-3 py-1.5 flex items-center gap-1.5 text-sm text-slate-300">
          <MapPin className="w-3.5 h-3.5 text-sky-400" />
          {farms.length} farm{farms.length !== 1 ? 's' : ''}
        </div>
      )}
    </div>
  );
}
