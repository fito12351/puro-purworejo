'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CARTO_VOYAGER_TILE_URL,
  fetchOsrmRoute,
  OSM_STANDARD_TILE_URL,
  PURWOREJO_CENTER,
  PURWOREJO_WAVE1_ZONES,
} from '@puro/shared';
import type { LiveDriverPin } from './sandboxAdminData';

interface Props {
  drivers: LiveDriverPin[];
  selectedId: string;
  showZones: boolean;
  fitTrigger: number;
  onSelectDriver: (id: string) => void;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function makeDriverDivIcon(driver: LiveDriverPin, isSelected: boolean): L.DivIcon {
  const bg =
    driver.status === 'ISSUE'
      ? '#E11D48'
      : driver.status === 'ON_DELIVERY'
        ? '#2563EB'
        : '#1F8A5B';
  const shortName = escapeHtml(driver.name.split(' ')[0] ?? driver.name);
  const badgeText = driver.status === 'ISSUE' ? '!' : escapeHtml(driver.id.replace(/^DRV-?/i, '').slice(0, 3));
  const ringShadow = isSelected ? '0 0 0 4px #F6C945, 0 4px 0 #172620' : '0 3px 0 #172620';
  const tagBg = isSelected ? '#172620' : '#FFFFFF';
  const tagColor = isSelected ? '#FFFFFF' : '#172620';

  return L.divIcon({
    className: 'puro-leaflet-driver-icon',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);cursor:pointer;">
        <div style="background:${tagBg};color:${tagColor};border:2px solid #172620;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:800;white-space:nowrap;margin-bottom:4px;box-shadow:0 2px 0 #172620;">
          ${shortName}
        </div>
        <div style="position:relative;width:28px;height:28px;border-radius:50%;background:${bg};border:2.5px solid #172620;box-shadow:${ringShadow};display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-size:11px;font-weight:900;">
          ${
            driver.status === 'ISSUE'
              ? '<span style="position:absolute;inset:-8px;border-radius:50%;background:#E11D48;opacity:0.26;"></span>'
              : ''
          }
          <span style="position:relative;z-index:2;">${badgeText}</span>
        </div>
      </div>
    `,
  });
}

function makeTargetDivIcon(label: string): L.DivIcon {
  const safe = escapeHtml(label);
  return L.divIcon({
    className: 'puro-leaflet-target-icon',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div style="background:#6D3BB3;color:#FFFFFF;border:2px solid #172620;border-radius:8px;padding:1px 6px;font-size:10px;font-weight:800;white-space:nowrap;margin-bottom:3px;">
          ${safe}
        </div>
        <div style="width:14px;height:14px;border-radius:50%;background:#F6C945;border:2.5px solid #172620;box-shadow:0 2px 0 #172620;"></div>
      </div>
    `,
  });
}

export default function LeafletFleetCanvas({
  drivers,
  selectedId,
  showZones,
  fitTrigger,
  onSelectDriver,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const zoneLayerRef = useRef<L.LayerGroup | null>(null);
  const driverLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const routeCacheRef = useRef<Map<string, { coords: Array<[number, number]>; isOsrm: boolean }>>(new Map());
  const driversRef = useRef<LiveDriverPin[]>(drivers);
  driversRef.current = drivers;
  const [tileSource, setTileSource] = useState<'CartoDB Voyager' | 'OpenStreetMap'>('CartoDB Voyager');
  const [isOffline, setIsOffline] = useState(false);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let mounted = true;

    const updateOnline = () => {
      if (mounted) setIsOffline(!navigator.onLine);
    };
    updateOnline();
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);

    const map = L.map(containerRef.current, {
      center: [PURWOREJO_CENTER.lat, PURWOREJO_CENTER.lng],
      zoom: 13,
      zoomControl: true,
    });

    let tileErrors = 0;
    let switchedToOsm = false;
    const primaryTiles = L.tileLayer(CARTO_VOYAGER_TILE_URL, {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap &copy; CARTO',
    }).addTo(map);

    primaryTiles.on('tileerror', () => {
      tileErrors += 1;
      if (tileErrors >= 3 && !switchedToOsm && mounted) {
        switchedToOsm = true;
        map.removeLayer(primaryTiles);
        L.tileLayer(OSM_STANDARD_TILE_URL, {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);
        setTileSource('OpenStreetMap');
      }
    });

    zoneLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    driverLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      mounted = false;
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
      map.remove();
      mapRef.current = null;
      zoneLayerRef.current = null;
      driverLayerRef.current = null;
      routeLayerRef.current = null;
    };
  }, []);

  // Render Wave 1 Geofence Polygons
  useEffect(() => {
    const group = zoneLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showZones) return;

    for (const zone of PURWOREJO_WAVE1_ZONES) {
      L.polygon(zone.polygon, {
        color: zone.color,
        weight: 2,
        dashArray: '6 5',
        fillColor: zone.color,
        fillOpacity: 0.09,
      })
        .bindTooltip(`${zone.name} · Wave ${zone.wave} Aktif`, { sticky: true })
        .addTo(group);
    }
  }, [showZones]);

  // Render Drivers & Active Routes
  useEffect(() => {
    const drvGroup = driverLayerRef.current;
    const rtGroup = routeLayerRef.current;
    if (!drvGroup || !rtGroup) return;

    drvGroup.clearLayers();
    rtGroup.clearLayers();

    let cancelled = false;

    for (const d of drivers) {
      const marker = L.marker([d.lat, d.lng], {
        icon: makeDriverDivIcon(d, d.id === selectedId),
        zIndexOffset: d.id === selectedId ? 1000 : d.status === 'ISSUE' ? 600 : 200,
      });
      marker.on('click', () => onSelectDriver(d.id));
      marker.addTo(drvGroup);

      if (d.routeTarget && typeof d.routeTarget.lat === 'number' && typeof d.routeTarget.lng === 'number') {
        const targetLat = d.routeTarget.lat;
        const targetLng = d.routeTarget.lng;
        L.marker([targetLat, targetLng], {
          icon: makeTargetDivIcon(d.routeTarget.label),
          zIndexOffset: 150,
        }).addTo(drvGroup);

        const routeColor = d.status === 'ISSUE' ? '#E11D48' : '#2563EB';
        const cacheKey = `${d.id}:${d.lat.toFixed(3)},${d.lng.toFixed(3)}->${targetLat.toFixed(3)},${targetLng.toFixed(3)}`;
        const cached = routeCacheRef.current.get(cacheKey);
        if (cached) {
          L.polyline(cached.coords, {
            color: routeColor,
            weight: 4,
            opacity: 0.85,
            dashArray: cached.isOsrm ? undefined : '7 6',
          }).addTo(rtGroup);
        } else {
          void fetchOsrmRoute(
            { lat: d.lat, lng: d.lng },
            { lat: targetLat, lng: targetLng },
            { timeoutMs: 3000 },
          ).then((route) => {
            routeCacheRef.current.set(cacheKey, {
              coords: route.coordinates,
              isOsrm: route.source === 'osrm',
            });
            if (cancelled || !routeLayerRef.current) return;
            L.polyline(route.coordinates, {
              color: routeColor,
              weight: 4,
              opacity: 0.85,
              dashArray: route.source === 'osrm' ? undefined : '7 6',
            }).addTo(routeLayerRef.current);
          });
        }
      }
    }

    return () => {
      cancelled = true;
    };
  }, [drivers, selectedId, onSelectDriver]);

  // Pan smoothly to selected driver (reads latest coords via ref without resetting on poll)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const target = driversRef.current.find((d) => d.id === selectedId);
    if (target) {
      map.panTo([target.lat, target.lng], { animate: true, duration: 0.5 });
    }
  }, [selectedId]);

  // Auto-fit all visible drivers ONLY when user explicitly clicks "Fokus Semua Armada"
  useEffect(() => {
    const map = mapRef.current;
    if (!map || fitTrigger === 0) return;
    const list = driversRef.current;
    if (list.length === 0) {
      map.setView([PURWOREJO_CENTER.lat, PURWOREJO_CENTER.lng], 13);
      return;
    }
    const pts: Array<[number, number]> = list.map((d) => [d.lat, d.lng]);
    for (const d of list) {
      if (d.routeTarget?.lat !== undefined && d.routeTarget?.lng !== undefined) {
        pts.push([d.routeTarget.lat, d.routeTarget.lng]);
      }
    }
    if (pts.length === 1) {
      map.setView(pts[0]!, 15);
    } else {
      map.fitBounds(pts, { padding: [44, 44], maxZoom: 15 });
    }
  }, [fitTrigger]);

  return (
    <div style={{ position: 'relative', width: '100%', height: 420, borderRadius: 14, overflow: 'hidden', border: '2px solid #172620' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%', zIndex: 1 }} />
      <div
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          zIndex: 500,
          background: 'rgba(255,255,255,0.94)',
          border: '2px solid #172620',
          borderRadius: 999,
          padding: '4px 10px',
          fontSize: 11,
          fontWeight: 800,
          color: '#172620',
          boxShadow: '0 2px 0 #172620',
        }}
      >
        {isOffline ? 'Offline · Cache Peta' : `Peta Live · ${tileSource}`}
      </div>
    </div>
  );
}
