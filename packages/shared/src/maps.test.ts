import { describe, expect, it } from 'vitest';
import {
  buildGoogleMapsNavigationUrl,
  buildLeafletMapHtml,
  checkPurworejoGeofenceLocal,
  estimateRoadDistanceMeters,
  haversineDistanceMeters,
  PURWOREJO_CENTER,
  PURWOREJO_WAVE1_ZONES,
} from './maps';

describe('Purworejo Shared Maps Engine', () => {
  it('recognizes Wave 1 active zones and rejects out-of-regency coordinates for delivery', () => {
    const alunAlun = checkPurworejoGeofenceLocal(PURWOREJO_CENTER);
    expect(alunAlun.inPurworejo).toBe(true);
    expect(alunAlun.allowedDelivery).toBe(true);
    expect(alunAlun.zoneCode).toBe('PWR_KOTA');

    const kutoarjo = checkPurworejoGeofenceLocal({ lat: -7.7248, lng: 109.9112 });
    expect(kutoarjo.allowedDelivery).toBe(true);
    expect(kutoarjo.zoneCode).toBe('KUTOARJO');

    const yogyakarta = checkPurworejoGeofenceLocal({ lat: -7.7956, lng: 110.3695 });
    expect(yogyakarta.inPurworejo).toBe(false);
    expect(yogyakarta.allowedDelivery).toBe(false);
    expect(yogyakarta.allowedSelfPickup).toBe(false);
  });

  it('computes Haversine and road-estimated distance between Purworejo Kota and Kutoarjo', () => {
    const straight = haversineDistanceMeters(PURWOREJO_CENTER, { lat: -7.7248, lng: 109.9112 });
    const road = estimateRoadDistanceMeters(PURWOREJO_CENTER, { lat: -7.7248, lng: 109.9112 });
    expect(straight).toBeGreaterThan(9_000);
    expect(straight).toBeLessThan(12_500);
    expect(road).toBeGreaterThan(straight);
  });

  it('builds a zero-cost Google Maps driving navigation deep link', () => {
    const url = buildGoogleMapsNavigationUrl(-7.7164, 109.9631);
    expect(url).toContain('https://www.google.com/maps/dir/?');
    expect(url).toContain('destination=-7.716400%2C109.963100');
    expect(url).toContain('travelmode=driving');
  });

  it('generates self-contained Leaflet HTML with Carto Voyager, OSM fallback, XSS escaping, and Wave 1 polygons', () => {
    const html = buildLeafletMapHtml({
      center: PURWOREJO_CENTER,
      markers: [
        {
          id: 'drv',
          lat: PURWOREJO_CENTER.lat,
          lng: PURWOREJO_CENTER.lng,
          label: 'Warung </script><script>alert(1)</script>',
          role: 'driver',
          pulse: true,
        },
      ],
      showWave1Zones: true,
      interactivePin: true,
    });
    expect(html).toContain('basemaps.cartocdn.com/rastertiles/voyager');
    expect(html).toContain('tile.openstreetmap.org');
    expect(html).toContain('PIN_MOVE');
    expect(html).toContain('window.__puroUpdateMap');
    expect(html).not.toContain('</script><script>alert(1)');
    expect(PURWOREJO_WAVE1_ZONES).toHaveLength(4);
  });
});
