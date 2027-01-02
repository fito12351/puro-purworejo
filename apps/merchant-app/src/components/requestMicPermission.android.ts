import { PermissionsAndroid } from 'react-native';

export async function requestMicrophonePermission(appName: string): Promise<boolean> {
  try {
    const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
      title: `Izin Mikrofon ${appName}`,
      message: `${appName} memerlukan akses mikrofon untuk panggilan suara in-app yang aman.`,
      buttonPositive: 'Izinkan',
      buttonNegative: 'Tolak',
    });
    return res === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}
