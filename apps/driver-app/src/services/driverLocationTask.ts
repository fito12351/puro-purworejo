import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LatLng } from '@puro/shared';

export const DRIVER_BG_LOCATION_TASK = 'PURO_DRIVER_BACKGROUND_GPS_TASK';
const BG_API_URL_KEY = 'puro_driver_bg_api_url';
const BG_ORDER_ID_KEY = 'puro_driver_bg_active_order_id';
const DRIVER_TOKEN_KEY = 'puro_driver_jwt_token';

interface BackgroundLocationTaskPayload {
  locations?: Location.LocationObject[];
}

if (!TaskManager.isTaskDefined(DRIVER_BG_LOCATION_TASK)) {
  TaskManager.defineTask<BackgroundLocationTaskPayload>(
    DRIVER_BG_LOCATION_TASK,
    async ({ data, error }) => {
      if (error || !data?.locations?.length) return;
      const latest = data.locations[data.locations.length - 1];
      if (!latest) return;

      try {
        const [token, apiUrl, activeOrderId] = await Promise.all([
          AsyncStorage.getItem(DRIVER_TOKEN_KEY),
          AsyncStorage.getItem(BG_API_URL_KEY),
          AsyncStorage.getItem(BG_ORDER_ID_KEY),
        ]);
        if (!token || !apiUrl) return;

        await fetch(`${apiUrl.replace(/\/+$/, '')}/v1/driver/location`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            lat: latest.coords.latitude,
            lng: latest.coords.longitude,
            orderId: activeOrderId || undefined,
          }),
        });
      } catch {
        // Silent retry on next GPS heartbeat
      }
    },
  );
}

export interface DriverGpsStartResult {
  mode: 'background' | 'foreground' | 'denied';
  initialCoord: LatLng | null;
  stopForeground?: () => void;
}

export async function startDriverGpsTracking(options: {
  apiUrl: string;
  activeOrderId?: string;
  onCoord: (coord: LatLng) => void;
  onHeartbeat: (coord: LatLng) => Promise<void>;
}): Promise<DriverGpsStartResult> {
  await AsyncStorage.setItem(BG_API_URL_KEY, options.apiUrl);
  if (options.activeOrderId) {
    await AsyncStorage.setItem(BG_ORDER_ID_KEY, options.activeOrderId);
  } else {
    await AsyncStorage.removeItem(BG_ORDER_ID_KEY);
  }

  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') {
    return { mode: 'denied', initialCoord: null };
  }

  let initialCoord: LatLng | null = null;
  try {
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    initialCoord = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    options.onCoord(initialCoord);
    void options.onHeartbeat(initialCoord).catch(() => {});
  } catch {
    // Device may not have a fresh GPS fix yet
  }

  // Attempt Background Location + Android Foreground Service (Play Store compliant — called only after Prominent Disclosure)
  let mode: 'background' | 'foreground' = 'foreground';
  try {
    const bg = await Location.requestBackgroundPermissionsAsync();
    if (bg.status === 'granted') {
      const alreadyRunning = await Location.hasStartedLocationUpdatesAsync(
        DRIVER_BG_LOCATION_TASK,
      );
      if (!alreadyRunning) {
        await Location.startLocationUpdatesAsync(DRIVER_BG_LOCATION_TASK, {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 12_000,
          distanceInterval: 20,
          pausesUpdatesAutomatically: false,
          foregroundService: {
            notificationTitle: 'PuroDriver Aktif Melacak Pengantaran',
            notificationBody: 'Lokasi GPS dibagikan aman ke pembeli & admin Purworejo saat online.',
            notificationColor: '#1F8A5B',
          },
        });
      }
      mode = 'background';
    }
  } catch {
    // Fallback cleanly to foreground tracking if device/OS declines background service
    mode = 'foreground';
  }

  let lastSentAt = initialCoord ? Date.now() : 0;
  const sub = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 10_000,
      distanceInterval: 15,
    },
    (loc) => {
      const coord: LatLng = {
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
      };
      options.onCoord(coord);
      // Hindari duplikasi heartbeat bila background task sudah mengirim lokasi secara berkala
      if (mode !== 'background' && Date.now() - lastSentAt >= 10_000) {
        lastSentAt = Date.now();
        void options.onHeartbeat(coord).catch(() => {});
      }
    },
  );

  return {
    mode,
    initialCoord,
    stopForeground: () => {
      sub.remove();
    },
  };
}

export async function stopDriverGpsTracking(): Promise<void> {
  try {
    const running = await Location.hasStartedLocationUpdatesAsync(DRIVER_BG_LOCATION_TASK);
    if (running) {
      await Location.stopLocationUpdatesAsync(DRIVER_BG_LOCATION_TASK);
    }
  } catch {
    // Ignore when task is not active
  }
}
