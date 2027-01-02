import { PermissionsAndroid, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';

export async function requestForegroundLocationPermission(): Promise<boolean> {
  try {
    const res = await Location.requestForegroundPermissionsAsync();
    return res.status === 'granted';
  } catch {
    return false;
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    if (typeof Platform.Version === 'number' && Platform.Version >= 33) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        {
          title: 'Izin Notifikasi Puro',
          message:
            'Puro memerlukan izin notifikasi untuk memberi info status pesanan, QRIS, dan kedatangan driver.',
          buttonPositive: 'Izinkan',
          buttonNegative: 'Nanti',
        },
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }
    return true;
  } catch {
    return false;
  }
}

export async function requestCameraPermission(): Promise<boolean> {
  try {
    const res = await ImagePicker.requestCameraPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}
