export interface LatLng {
  lat: number;
  lng: number;
}

export interface PurworejoZoneDef {
  code: 'PWR_KOTA' | 'KUTOARJO' | 'BAYAN' | 'BANYUURIP';
  name: string;
  wave: number;
  color: string;
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
  /** Polygon [lat, lng] ring for Leaflet rendering */
  polygon: Array<[number, number]>;
}

export interface GeofenceCheckDto {
  inPurworejo: boolean;
  allowedDelivery: boolean;
  allowedSelfPickup: boolean;
  zoneCode: string | null;
  zoneName: string;
}

export interface RouteGeometryDto {
  distanceMeters: number;
  durationSeconds: number;
  source: 'osrm' | 'haversine-fallback';
  /** Array of [lat, lng] pairs for Leaflet polyline */
  coordinates: Array<[number, number]>;
}

export interface ReverseGeocodeResult {
  address: string;
  district: string;
  source: 'nominatim' | 'fallback';
}

export interface LeafletMarkerSpec {
  id: string;
  lat: number;
  lng: number;
  label: string;
  role: 'driver' | 'merchant' | 'buyer' | 'pickup' | 'dropoff' | 'issue' | 'pin';
  draggable?: boolean;
  pulse?: boolean;
  sublabel?: string;
}

export interface LeafletMapHtmlOptions {
  center: LatLng;
  zoom?: number;
  markers: LeafletMarkerSpec[];
  routeCoords?: Array<[number, number]>;
  routeColor?: string;
  routeDashed?: boolean;
  showWave1Zones?: boolean;
  interactivePin?: boolean;
  fitToBounds?: boolean;
  showZoomControl?: boolean;
}

export const PURWOREJO_CENTER: LatLng = {
  lat: -7.7139,
  lng: 110.0085,
};

export const PURWOREJO_BOUNDS = {
  latMin: -7.9,
  latMax: -7.5,
  lngMin: 109.75,
  lngMax: 110.16,
} as const;

export const PURWOREJO_WAVE1_ZONES: PurworejoZoneDef[] = [
  {
    code: 'PWR_KOTA',
    name: 'Kec. Purworejo',
    wave: 1,
    color: '#1F8A5B',
    latMin: -7.75,
    latMax: -7.68,
    lngMin: 109.98,
    lngMax: 110.04,
    polygon: [
      [-7.75, 109.98],
      [-7.75, 110.04],
      [-7.68, 110.04],
      [-7.68, 109.98],
    ],
  },
  {
    code: 'KUTOARJO',
    name: 'Kec. Kutoarjo',
    wave: 1,
    color: '#6D3BB3',
    latMin: -7.76,
    latMax: -7.69,
    lngMin: 109.88,
    lngMax: 109.95,
    polygon: [
      [-7.76, 109.88],
      [-7.76, 109.95],
      [-7.69, 109.95],
      [-7.69, 109.88],
    ],
  },
  {
    code: 'BAYAN',
    name: 'Kec. Bayan',
    wave: 1,
    color: '#0D9488',
    latMin: -7.75,
    latMax: -7.69,
    lngMin: 109.94,
    lngMax: 109.99,
    polygon: [
      [-7.75, 109.94],
      [-7.75, 109.99],
      [-7.69, 109.99],
      [-7.69, 109.94],
    ],
  },
  {
    code: 'BANYUURIP',
    name: 'Kec. Banyuurip',
    wave: 1,
    color: '#D97706',
    latMin: -7.8,
    latMax: -7.73,
    lngMin: 109.95,
    lngMax: 110.02,
    polygon: [
      [-7.8, 109.95],
      [-7.8, 110.02],
      [-7.73, 110.02],
      [-7.73, 109.95],
    ],
  },
];

export const OSM_STANDARD_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const ESRI_WORLD_STREET_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
/** @deprecated CARTO now requires an API key for raster tiles; prefer OSM_STANDARD_TILE_URL */
export const CARTO_VOYAGER_TILE_URL = OSM_STANDARD_TILE_URL;

export function checkPurworejoGeofenceLocal(point: LatLng): GeofenceCheckDto {
  const inPurworejo =
    point.lat >= PURWOREJO_BOUNDS.latMin &&
    point.lat <= PURWOREJO_BOUNDS.latMax &&
    point.lng >= PURWOREJO_BOUNDS.lngMin &&
    point.lng <= PURWOREJO_BOUNDS.lngMax;

  const matched = PURWOREJO_WAVE1_ZONES.find(
    (z) =>
      point.lat >= z.latMin &&
      point.lat <= z.latMax &&
      point.lng >= z.lngMin &&
      point.lng <= z.lngMax,
  );

  return {
    inPurworejo,
    allowedDelivery: Boolean(matched),
    allowedSelfPickup: inPurworejo,
    zoneCode: matched?.code ?? null,
    zoneName: matched?.name ?? (inPurworejo ? 'Kab. Purworejo (Luar Wave 1)' : 'Di luar Purworejo'),
  };
}

export function haversineDistanceMeters(a: LatLng, b: LatLng): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}

export function estimateRoadDistanceMeters(a: LatLng, b: LatLng): number {
  return Math.max(350, Math.round(haversineDistanceMeters(a, b) * 1.35));
}

export function buildGoogleMapsNavigationUrl(lat: number, lng: number): string {
  const dest = `${lat.toFixed(6)},${lng.toFixed(6)}`;
  const query = new URLSearchParams({
    api: '1',
    destination: dest,
    travelmode: 'driving',
  });
  return `https://www.google.com/maps/dir/?${query.toString()}`;
}

export function buildGoogleMapsViewUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

export async function fetchOsrmRoute(
  pickup: LatLng,
  dropoff: LatLng,
  options?: { osrmBaseUrl?: string; timeoutMs?: number },
): Promise<RouteGeometryDto> {
  const baseUrl = (options?.osrmBaseUrl?.trim() || 'https://router.project-osrm.org').replace(
    /\/+$/,
    '',
  );
  const timeoutMs = options?.timeoutMs ?? 3500;
  const url = `${baseUrl}/route/v1/driving/${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}?overview=full&geometries=geojson`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (res.ok) {
        const json = (await res.json()) as {
          routes?: Array<{
            distance?: number;
            duration?: number;
            geometry?: { coordinates?: Array<[number, number]> };
          }>;
        };
        const route = json.routes?.[0];
        const rawCoords = route?.geometry?.coordinates;
        if (
          route &&
          typeof route.distance === 'number' &&
          route.distance > 0 &&
          Array.isArray(rawCoords) &&
          rawCoords.length >= 2
        ) {
          return {
            distanceMeters: Math.max(350, Math.round(route.distance)),
            durationSeconds: Math.max(60, Math.round(route.duration ?? route.distance / 7.5)),
            source: 'osrm',
            coordinates: rawCoords.map(([lng, lat]) => [lat, lng] as [number, number]),
          };
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Graceful fallback below
  }

  const distanceMeters = estimateRoadDistanceMeters(pickup, dropoff);
  return {
    distanceMeters,
    durationSeconds: Math.max(120, Math.round(distanceMeters / 7.5)),
    source: 'haversine-fallback',
    coordinates: [
      [pickup.lat, pickup.lng],
      [dropoff.lat, dropoff.lng],
    ],
  };
}

export async function reverseGeocodePurworejo(
  lat: number,
  lng: number,
  timeoutMs = 4000,
): Promise<ReverseGeocodeResult> {
  const localZone = checkPurworejoGeofenceLocal({ lat, lng });
  const fallback: ReverseGeocodeResult = {
    address: `${localZone.zoneName}, Kab. Purworejo (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    district: localZone.zoneName,
    source: 'fallback',
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat.toFixed(6),
      )}&lon=${encodeURIComponent(lng.toFixed(6))}&accept-language=id`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'PuroPurworejoApp/1.0 (halo@puro.id)',
        },
      });
      if (!res.ok) return fallback;
      const json = (await res.json()) as {
        display_name?: string;
        address?: {
          road?: string;
          village?: string;
          suburb?: string;
          town?: string;
          city_district?: string;
          municipality?: string;
          county?: string;
        };
      };
      const addr = json.address;
      const road = addr?.road ?? addr?.village ?? addr?.suburb;
      const district =
        addr?.city_district ??
        addr?.municipality ??
        addr?.town ??
        addr?.village ??
        localZone.zoneName;
      const parts = [road, addr?.village && addr.village !== road ? addr.village : null, district, 'Kab. Purworejo'].filter(Boolean);
      const formatted =
        parts.length >= 2
          ? parts.join(', ')
          : json.display_name?.split(',').slice(0, 4).join(', ').trim() || fallback.address;
      return {
        address: formatted,
        district: district.replace(/^Kecamatan\s+/i, 'Kec. '),
        source: 'nominatim',
      };
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return fallback;
  }
}

function safeJsonForInlineScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function buildLeafletMapUpdateScript(options: {
  center?: LatLng;
  markers?: LeafletMarkerSpec[];
  routeCoords?: Array<[number, number]>;
  routeColor?: string;
  routeDashed?: boolean;
  fitToBounds?: boolean;
}): string {
  const payload = safeJsonForInlineScript(options);
  return `window.__puroUpdateMap && window.__puroUpdateMap(${payload}); true;`;
}

export function buildLeafletMapHtml(options: LeafletMapHtmlOptions): string {
  const payload = safeJsonForInlineScript({
    center: [options.center.lat, options.center.lng],
    zoom: options.zoom ?? 14,
    markers: options.markers,
    routeCoords: options.routeCoords ?? [],
    routeColor: options.routeColor ?? '#1F8A5B',
    routeDashed: Boolean(options.routeDashed),
    showWave1Zones: Boolean(options.showWave1Zones),
    interactivePin: Boolean(options.interactivePin),
    fitToBounds: options.fitToBounds !== false,
    showZoomControl: options.showZoomControl !== false,
    zones: PURWOREJO_WAVE1_ZONES,
    osmUrl: OSM_STANDARD_TILE_URL,
    esriUrl: ESRI_WORLD_STREET_TILE_URL,
  });

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; background: #EAF7F0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; overflow: hidden; }
    .leaflet-control-attribution { font-size: 9px !important; background: rgba(255,255,255,0.82) !important; padding: 1px 5px !important; border-radius: 6px 0 0 0; }
    .leaflet-control-zoom { border: 2px solid #172620 !important; border-radius: 12px !important; overflow: hidden; box-shadow: 0 3px 0 #172620 !important; }
    .leaflet-control-zoom a { color: #172620 !important; font-weight: 800 !important; width: 28px !important; height: 28px !important; line-height: 26px !important; }
    .softy-pin { display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%); }
    .softy-pin-tag {
      background: #172620; color: #FFFFFF; font-size: 10px; font-weight: 800;
      padding: 2px 7px; border-radius: 999px; white-space: nowrap;
      margin-bottom: 3px; border: 1.5px solid #FFFFFF; box-shadow: 0 2px 6px rgba(23,38,32,0.28);
    }
    .softy-pin-dot {
      width: 24px; height: 24px; border-radius: 50%; border: 2.5px solid #172620;
      box-shadow: 0 3px 0 #172620; display: flex; align-items: center; justify-content: center;
      color: #FFFFFF; font-size: 11px; font-weight: 900; position: relative;
    }
    .softy-pin-pulse::before {
      content: ''; position: absolute; inset: -7px; border-radius: 50%;
      background: currentColor; opacity: 0.28; animation: pulseRing 1.8s ease-out infinite;
    }
    @keyframes pulseRing {
      0% { transform: scale(0.7); opacity: 0.45; }
      100% { transform: scale(1.7); opacity: 0; }
    }
    #offline-banner {
      display: none; position: fixed; bottom: 8px; left: 8px; right: 8px; z-index: 9999;
      background: #FEF6D8; color: #172620; border: 2px solid #172620; border-radius: 12px;
      padding: 7px 10px; font-size: 11px; font-weight: 800; text-align: center;
      box-shadow: 0 3px 0 #172620;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <div id="offline-banner">Mode Offline · Peta jalan otomatis tampil saat sinyal kembali</div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    (function () {
      var cfg = ${payload};
      var banner = document.getElementById('offline-banner');
      function updateOnlineState() {
        banner.style.display = navigator.onLine ? 'none' : 'block';
      }
      window.addEventListener('online', updateOnlineState);
      window.addEventListener('offline', updateOnlineState);
      updateOnlineState();

      if (typeof L === 'undefined') {
        banner.style.display = 'block';
        banner.textContent = 'Peta menunggu koneksi internet...';
        return;
      }

      var map = L.map('map', {
        center: cfg.center,
        zoom: cfg.zoom,
        zoomControl: cfg.showZoomControl,
        attributionControl: true
      });

      var tileErrors = 0;
      var fallbackActive = false;
      var primaryLayer = L.tileLayer(cfg.osmUrl, {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      primaryLayer.on('tileerror', function () {
        tileErrors++;
        if (tileErrors >= 3 && !fallbackActive) {
          fallbackActive = true;
          map.removeLayer(primaryLayer);
          L.tileLayer(cfg.esriUrl, {
            maxZoom: 19,
            attribution: 'Tiles &copy; Esri'
          }).addTo(map);
        }
      });

      if (cfg.showWave1Zones) {
        cfg.zones.forEach(function (z) {
          L.polygon(z.polygon, {
            color: z.color,
            weight: 1.6,
            dashArray: '5 4',
            fillColor: z.color,
            fillOpacity: 0.08
          }).addTo(map);
        });
      }

      var roleColors = {
        driver: { bg: '#1F8A5B', text: 'D', ring: '#1F8A5B' },
        merchant: { bg: '#6D3BB3', text: 'M', ring: '#6D3BB3' },
        buyer: { bg: '#172620', text: 'B', ring: '#172620' },
        pickup: { bg: '#1F8A5B', text: 'J', ring: '#1F8A5B' },
        dropoff: { bg: '#6D3BB3', text: 'T', ring: '#6D3BB3' },
        issue: { bg: '#E11D48', text: '!', ring: '#E11D48' },
        pin: { bg: '#F6C945', text: '★', ring: '#F6C945' }
      };

      function makeIcon(m) {
        var st = roleColors[m.role] || roleColors.driver;
        var textColor = m.role === 'pin' ? '#172620' : '#FFFFFF';
        var pulseClass = m.pulse ? 'softy-pin-pulse' : '';
        var safeLabel = String(m.label || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return L.divIcon({
          className: '',
          iconSize: [0, 0],
          iconAnchor: [0, 0],
          html: '<div class="softy-pin">' +
            (safeLabel ? '<div class="softy-pin-tag">' + safeLabel + '</div>' : '') +
            '<div class="softy-pin-dot ' + pulseClass + '" style="background:' + st.bg + ';color:' + st.ring + ';"><span style="color:' + textColor + ';position:relative;z-index:2;">' + st.text + '</span></div>' +
            '</div>'
        });
      }

      function emitPinMove(lat, lng, markerId) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'PIN_MOVE', lat: lat, lng: lng, markerId: markerId || null }));
        }
      }

      var markerLayer = L.layerGroup().addTo(map);
      var routeLayer = L.layerGroup().addTo(map);
      var activeDraggableMarker = null;
      var activeDraggableId = null;

      function renderDynamicState(state, shouldFit) {
        markerLayer.clearLayers();
        routeLayer.clearLayers();
        activeDraggableMarker = null;
        activeDraggableId = null;

        var boundsPts = [];
        var markers = state.markers || [];
        var anyExplicitDraggable = markers.some(function (m) { return Boolean(m.draggable); });

        markers.forEach(function (m) {
          boundsPts.push([m.lat, m.lng]);
          var isDraggable = anyExplicitDraggable ? Boolean(m.draggable) : Boolean(cfg.interactivePin);
          var marker = L.marker([m.lat, m.lng], {
            icon: makeIcon(m),
            draggable: isDraggable
          }).addTo(markerLayer);

          if (isDraggable) {
            activeDraggableMarker = marker;
            activeDraggableId = m.id;
            marker.on('dragend', function () {
              var p = marker.getLatLng();
              emitPinMove(p.lat, p.lng, m.id);
            });
          }
        });

        var rCoords = state.routeCoords || [];
        if (rCoords.length >= 2) {
          rCoords.forEach(function (pt) { boundsPts.push(pt); });
          L.polyline(rCoords, {
            color: '#172620',
            weight: 7,
            opacity: 0.25,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(routeLayer);
          L.polyline(rCoords, {
            color: state.routeColor || cfg.routeColor,
            weight: 4.5,
            opacity: 0.95,
            dashArray: (state.routeDashed !== undefined ? state.routeDashed : cfg.routeDashed) ? '8 6' : undefined,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(routeLayer);
        }

        if (shouldFit && boundsPts.length >= 2) {
          try {
            map.fitBounds(boundsPts, { padding: [36, 36], maxZoom: 15 });
          } catch (e) {}
        } else if (state.center && !shouldFit) {
          try {
            map.panTo([state.center.lat, state.center.lng], { animate: true, duration: 0.35 });
          } catch (e) {}
        }
      }

      renderDynamicState({
        markers: cfg.markers,
        routeCoords: cfg.routeCoords,
        routeColor: cfg.routeColor,
        routeDashed: cfg.routeDashed
      }, cfg.fitToBounds);

      if (cfg.interactivePin) {
        map.on('click', function (e) {
          if (activeDraggableMarker) {
            activeDraggableMarker.setLatLng(e.latlng);
          }
          emitPinMove(e.latlng.lat, e.latlng.lng, activeDraggableId);
        });
      }

      window.__puroUpdateMap = function (next) {
        if (!next) return;
        renderDynamicState(next, Boolean(next.fitToBounds));
      };
    })();
  </script>
</body>
</html>`;
}
