import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  fetchOsrmRoute,
  PURWOREJO_CENTER,
  type LatLng,
  type LeafletMarkerSpec,
} from '@puro/shared';
import { LeafletMapView } from './LeafletMapView';
import { theme } from '../theme';

interface Props {
  /** 0 = Dikonfirmasi, 1 = Disiapkan, 2 = Di Jalan (Driver bergerak), 3 = Selesai */
  stepIndex: number;
  merchantName: string;
  etaMins: number;
  distanceKm: number;
  merchantCoord?: LatLng;
  buyerCoord?: LatLng;
  driverCoord?: LatLng | null;
}

const DEFAULT_MERCHANT_COORD: LatLng = { lat: -7.7118, lng: 110.0112 }; // Dekat Alun-Alun Purworejo
const DEFAULT_BUYER_COORD: LatLng = { lat: -7.7185, lng: 110.0028 }; // Sindurjan / Jl. A. Yani

export function PurworejoLiveMap({
  stepIndex,
  merchantName,
  etaMins,
  distanceKm,
  merchantCoord = DEFAULT_MERCHANT_COORD,
  buyerCoord = DEFAULT_BUYER_COORD,
  driverCoord,
}: Props) {
  const clamped = Math.max(0, Math.min(3, stepIndex));
  const [routeCoords, setRouteCoords] = useState<Array<[number, number]>>([
    [merchantCoord.lat, merchantCoord.lng],
    [buyerCoord.lat, buyerCoord.lng],
  ]);
  const [liveDistKm, setLiveDistKm] = useState(distanceKm);
  const [liveEtaMins, setLiveEtaMins] = useState(etaMins);

  useEffect(() => {
    let active = true;
    void fetchOsrmRoute(merchantCoord, buyerCoord, { timeoutMs: 3200 }).then((res) => {
      if (!active) return;
      setRouteCoords(res.coordinates);
      setLiveDistKm(Number((res.distanceMeters / 1000).toFixed(1)));
      setLiveEtaMins(Math.max(3, Math.round(res.durationSeconds / 60)));
    });
    return () => {
      active = false;
    };
  }, [merchantCoord.lat, merchantCoord.lng, buyerCoord.lat, buyerCoord.lng]);

  const computedDriverCoord = useMemo<LatLng>(() => {
    if (driverCoord) return driverCoord;
    if (routeCoords.length >= 2) {
      const ratios = [0.05, 0.2, 0.62, 1];
      const idx = Math.min(
        routeCoords.length - 1,
        Math.round((routeCoords.length - 1) * (ratios[clamped] ?? 0.5)),
      );
      const pt = routeCoords[idx]!;
      return { lat: pt[0], lng: pt[1] };
    }
    return PURWOREJO_CENTER;
  }, [driverCoord, routeCoords, clamped]);

  const markers = useMemo<LeafletMarkerSpec[]>(
    () => [
      {
        id: 'merchant',
        lat: merchantCoord.lat,
        lng: merchantCoord.lng,
        label: merchantName.slice(0, 18),
        role: 'merchant',
      },
      {
        id: 'buyer',
        lat: buyerCoord.lat,
        lng: buyerCoord.lng,
        label: 'Tujuan',
        role: 'buyer',
      },
      {
        id: 'driver',
        lat: computedDriverCoord.lat,
        lng: computedDriverCoord.lng,
        label: clamped >= 3 ? 'Tiba' : 'Driver',
        role: 'driver',
        pulse: clamped < 3,
      },
    ],
    [merchantCoord, buyerCoord, computedDriverCoord, merchantName, clamped],
  );

  return (
    <View style={styles.mapWrap}>
      <LeafletMapView
        height={240}
        center={computedDriverCoord}
        zoom={15}
        markers={markers}
        routeCoords={routeCoords}
        routeColor="#1F8A5B"
        showWave1Zones
        fitToBounds
        showZoomControl={false}
      />

      {/* Floating ETA Pill */}
      <View style={styles.etaPill}>
        <Ionicons name="bicycle" size={14} color="#F6C945" />
        <Text style={styles.etaPillText}>
          {clamped >= 3 ? 'Tiba di lokasi' : `${liveDistKm.toFixed(1)} km · ${liveEtaMins} mnt`}
        </Text>
      </View>

      {/* Merchant Tag */}
      <View style={styles.merchantChip}>
        <Ionicons name="storefront" size={12} color={theme.colors.primary} />
        <Text style={styles.merchantChipText} numberOfLines={1}>
          {merchantName}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapWrap: {
    width: '100%',
    height: 240,
    backgroundColor: '#EAF7F0',
    position: 'relative',
    overflow: 'hidden',
  },
  etaPill: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#172620',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    ...theme.shadow.md,
  },
  etaPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  merchantChip: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    maxWidth: 168,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#172620',
  },
  merchantChipText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.ink,
    flexShrink: 1,
  },
});
