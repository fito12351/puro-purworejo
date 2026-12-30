import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

interface Props {
  /** 0 = Dikonfirmasi, 1 = Disiapkan, 2 = Di Jalan (Driver bergerak), 3 = Selesai */
  stepIndex: number;
  merchantName: string;
  etaMins: number;
  distanceKm: number;
}

const DRIVER_POINTS = [
  { x: 256, y: 68 },
  { x: 242, y: 108 },
  { x: 172, y: 138 },
  { x: 86, y: 186 },
];

export function PurworejoLiveMap({ stepIndex, merchantName, etaMins, distanceKm }: Props) {
  const clamped = Math.max(0, Math.min(3, stepIndex));
  const driverPos = DRIVER_POINTS[clamped] ?? DRIVER_POINTS[0]!;

  return (
    <View style={styles.mapWrap}>
      <Svg width="100%" height="100%" viewBox="0 0 360 230" preserveAspectRatio="xMidYMid slice">
        {/* Base Map Land */}
        <Rect x="0" y="0" width="360" height="230" fill="#EFF4EE" />

        {/* City Blocks */}
        <Rect x="16" y="14" width="76" height="52" rx="8" fill="#E4ECE3" />
        <Rect x="108" y="18" width="90" height="44" rx="8" fill="#E4ECE3" />
        <Rect x="218" y="14" width="124" height="48" rx="8" fill="#E4ECE3" />
        <Rect x="18" y="84" width="84" height="62" rx="8" fill="#E4ECE3" />
        <Rect x="118" y="78" width="78" height="48" rx="10" fill="#D5EDD9" />
        <Rect x="220" y="82" width="120" height="54" rx="8" fill="#E4ECE3" />
        <Rect x="128" y="150" width="94" height="58" rx="8" fill="#E4ECE3" />
        <Rect x="240" y="152" width="104" height="62" rx="8" fill="#E4ECE3" />

        {/* Sungai Bogowonto */}
        <Path
          d="M 0 212 Q 95 198 188 182 T 360 156"
          stroke="#B9DCF8"
          strokeWidth="16"
          fill="none"
          strokeLinecap="round"
        />

        {/* Road Network */}
        <Line x1="0" y1="70" x2="360" y2="70" stroke="#FFFFFF" strokeWidth="10" />
        <Line x1="0" y1="138" x2="360" y2="138" stroke="#FFFFFF" strokeWidth="11" />
        <Line x1="106" y1="0" x2="106" y2="230" stroke="#FFFFFF" strokeWidth="10" />
        <Line x1="208" y1="0" x2="208" y2="230" stroke="#FFFFFF" strokeWidth="10" />
        <Line x1="262" y1="0" x2="262" y2="230" stroke="#FFFFFF" strokeWidth="8" />

        {/* Map Labels */}
        <SvgText x="157" y="106" fill="#2A7A50" fontSize="9" fontWeight="700" textAnchor="middle">
          ALUN-ALUN PWR
        </SvgText>
        <SvgText x="54" y="135" fill="#7D8C85" fontSize="8" fontWeight="600">
          JL. A. YANI
        </SvgText>
        <SvgText x="278" y="67" fill="#7D8C85" fontSize="8" fontWeight="600">
          JL. PEMUDA
        </SvgText>

        {/* Active Route Polyline */}
        <Path
          d="M 262 66 L 262 108 L 208 108 L 208 138 L 106 138 L 106 186 L 86 186"
          stroke="#168A52"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Path
          d="M 262 66 L 262 108 L 208 108 L 208 138 L 106 138 L 106 186 L 86 186"
          stroke="#5AD392"
          strokeWidth="2"
          strokeDasharray="6 6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* Merchant Pin */}
        <G x={262} y={62}>
          <Circle cx="0" cy="0" r="15" fill="#168A52" opacity="0.18" />
          <Circle cx="0" cy="0" r="10" fill="#FFFFFF" stroke="#168A52" strokeWidth="2.5" />
          <Circle cx="0" cy="0" r="4" fill="#168A52" />
        </G>

        {/* Buyer Home Pin */}
        <G x={86} y={186}>
          <Circle cx="0" cy="0" r="15" fill="#101828" opacity="0.14" />
          <Circle cx="0" cy="0" r="10" fill="#101828" stroke="#FFFFFF" strokeWidth="2.5" />
          <Circle cx="0" cy="0" r="3.5" fill="#FFFFFF" />
        </G>

        {/* Live Driver Marker */}
        <G x={driverPos.x} y={driverPos.y}>
          <Circle cx="0" cy="0" r="18" fill="#168A52" opacity="0.22" />
          <Circle cx="0" cy="0" r="12" fill="#168A52" stroke="#FFFFFF" strokeWidth="2.5" />
          <Circle cx="0" cy="0" r="4" fill="#F5B82E" />
        </G>
      </Svg>

      {/* Floating ETA Pill (Modeled on Reference 3) */}
      <View style={styles.etaPill}>
        <Ionicons name="bicycle" size={14} color="#F5B82E" />
        <Text style={styles.etaPillText}>
          {clamped >= 3 ? 'Tiba di lokasi' : `${distanceKm.toFixed(1)} km · ${etaMins} mnt`}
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
    height: 230,
    backgroundColor: '#EFF4EE',
    position: 'relative',
    overflow: 'hidden',
  },
  etaPill: {
    position: 'absolute',
    top: 96,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#101828',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    ...theme.shadow.md,
  },
  etaPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  merchantChip: {
    position: 'absolute',
    top: 14,
    right: 14,
    maxWidth: 168,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    ...theme.shadow.sm,
  },
  merchantChipText: {
    color: theme.colors.ink,
    fontSize: 11,
    fontWeight: '700',
  },
});
