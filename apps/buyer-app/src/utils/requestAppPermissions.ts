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
  return true;
}

export async function requestCameraPermission(): Promise<boolean> {
  try {
    const res = await ImagePicker.requestCameraPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}
