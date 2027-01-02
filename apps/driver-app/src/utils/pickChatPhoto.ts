import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export interface PickedChatPhoto {
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  base64Data: string;
}

const MAX_BASE64_LENGTH = 2_050_000;

function normalizeMimeType(raw?: string | null): 'image/jpeg' | 'image/png' | 'image/webp' {
  const lower = (raw ?? '').toLowerCase();
  if (lower === 'image/png') return 'image/png';
  if (lower === 'image/webp') return 'image/webp';
  return 'image/jpeg';
}

async function launchFromSource(source: 'CAMERA' | 'GALLERY'): Promise<PickedChatPhoto | null> {
  if (source === 'CAMERA') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Izin Kamera Dibutuhkan', 'Aktifkan izin kamera agar bisa mengambil foto bukti pengantaran.');
      return null;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.55,
      base64: true,
      exif: false,
    });
    const asset = result.assets?.[0];
    const base64 = asset?.base64;
    if (result.canceled || !base64) return null;
    if (base64.length > MAX_BASE64_LENGTH) {
      Alert.alert('Foto Terlalu Besar', 'Ukuran foto melebihi batas 1,5 MB. Silakan coba foto ulang.');
      return null;
    }
    return {
      mimeType: normalizeMimeType(asset.mimeType),
      base64Data: base64,
    };
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.55,
    base64: true,
    exif: false,
  });
  const asset = result.assets?.[0];
  const base64 = asset?.base64;
  if (result.canceled || !base64) return null;
  if (base64.length > MAX_BASE64_LENGTH) {
    Alert.alert('Foto Terlalu Besar', 'Ukuran foto melebihi batas 1,5 MB. Pilih foto lain yang lebih ringan.');
    return null;
  }
  return {
    mimeType: normalizeMimeType(asset.mimeType),
    base64Data: base64,
  };
}

export function pickChatPhotoWithPrompt(title = 'Kirim Foto Bukti'): Promise<PickedChatPhoto | null> {
  return new Promise((resolve) => {
    Alert.alert(title, 'Pilih sumber foto yang ingin dikirim:', [
      {
        text: 'Ambil Foto (Kamera)',
        onPress: () => {
          void launchFromSource('CAMERA')
            .then(resolve)
            .catch(() => {
              Alert.alert('Kamera Tidak Tersedia', 'Coba pilih foto dari galeri perangkat.');
              resolve(null);
            });
        },
      },
      {
        text: 'Pilih dari Galeri',
        onPress: () => {
          void launchFromSource('GALLERY')
            .then(resolve)
            .catch(() => {
              Alert.alert('Gagal Membuka Galeri', 'Silakan coba beberapa saat lagi.');
              resolve(null);
            });
        },
      },
      {
        text: 'Batal',
        style: 'cancel',
        onPress: () => resolve(null),
      },
    ]);
  });
}
