# Panduan Build File `.apk` (Preview Teman) & `.aab` (Google Play Store) — Puro

Seluruh konfigurasi **Expo EAS Build** (`eas.json`, `metro.config.js`, `babel.config.js`, `index.js`, dan `app.json` dengan izin Android yang terisolasi) sudah terpasang di ketiga app:
- `apps/buyer-app` → **Puro** (`id.puro.app`)
- `apps/merchant-app` → **PuroMitra** (`id.puro.mitra`)
- `apps/driver-app` → **PuroDriver** (`id.puro.driver`)

---

## Langkah 1 — Buat Akun Gratis Expo & Login (Cukup 1× Saja)
1. Daftar akun gratis di **https://expo.dev** (Gratis 30 build Android/bulan di paket Free!).
2. Buka PowerShell di folder proyek, lalu install & login EAS CLI:
   ```powershell
   $env:NODE_OPTIONS="--use-system-ca"
   npm install -g eas-cli
   eas login
   ```
   *(Masukkan email & password akun `expo.dev` kamu.)*

---

## Langkah 2 — Build 3 File `.apk` Asli untuk Dibagi ke Grup WA Teman!
Jalankan satu per satu (saat ditanya *"Generate a new Android Keystore?"* ketik **`Y`**):

```powershell
# 1. Build Puro (Pembeli) -> menghasilkan link download .apk
cd "c:\Users\A S U S\Documents\fito\Purworejo Hub\apps\buyer-app"
eas build -p android --profile preview

# 2. Build PuroMitra (UMKM) -> menghasilkan link download .apk
cd "c:\Users\A S U S\Documents\fito\Purworejo Hub\apps\merchant-app"
eas build -p android --profile preview

# 3. Build PuroDriver (Driver) -> menghasilkan link download .apk
cd "c:\Users\A S U S\Documents\fito\Purworejo Hub\apps\driver-app"
eas build -p android --profile preview
```

Setiap build selesai (±5–8 menit di server cloud Expo — laptop kamu nggak perlu spek tinggi atau Android Studio!), EAS akan langsung mengeluarkan **QR Code & link download `.apk`** yang tinggal kamu bagikan ke grup WA teman-temanmu!

---

## Langkah 3 — Saat Siap Upload ke Google Play Store (`.aab`)
Ketika akun Google Play Console sudah siap, cukup ganti `--profile preview` menjadi `--profile production` di ketiga folder:
```powershell
eas build -p android --profile production
```
Output-nya otomatis berupa file **`.aab` (Android App Bundle)** yang siap langsung di-upload ke Google Play Console (Closed Testing 14 hari → Production).
