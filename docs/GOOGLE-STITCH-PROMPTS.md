# Paket Prompt Lengkap Google Stitch — Ekosistem Aplikasi Puro (4 Apps)

Dokumen ini berisi **prompt siap copy-paste untuk Google Stitch (`stitch.withgoogle.com`)** untuk mendesain seluruh **4 aplikasi Puro** dengan **1 bahasa desain yang seragam (Unified Puro Design System)** mengacu pada gaya visual **Puro Pembeli (`buyer-app`)**:

1. **App 1 — Puro (Pembeli)** *(Mobile App · Android/iOS)*
2. **App 2 — PuroMitra (UMKM)** *(Mobile App · Android/iOS)*
3. **App 3 — PuroDriver (Kurir/Driver)** *(Mobile App · Android/iOS)*
4. **App 4 — Puro Web Admin (`Puro Command`)** *(Desktop Web Dashboard · 1440px)*

---

## Cara Pakai di Google Stitch (Biar 4 App 100% Seragam Stylenya)

1. **Buat 4 project terpisah di Google Stitch:**
   - 3 project mode **Mobile App** (`Puro Pembeli`, `PuroMitra`, `PuroDriver`).
   - 1 project mode **Web App** (`Puro Web Admin`).
2. **Mulai dari `Puro Pembeli` dulu:**
   - Copy-paste **Master Prompt App 1** ke Google Stitch → generate layar inti (`Home`, `Detail Toko`, `Checkout`, `Live Tracking`).
   - Setelah hasilnya pas, lanjutkan paste **Follow-up Prompt** satu per satu di **project Stitch yang sama** untuk layar lainnya (`Onboarding`, `PuroKirim`, `QRIS`, `Chat`, `Profil`, `CS`).
3. **Samakan style ke `PuroMitra`, `PuroDriver`, & `Puro Web Admin`:**
   - **Trik paling ampuh di Stitch:** Export/screenshot 1 layar terbaik dari `Puro Pembeli` (misal layar Home), lalu lampirkan sebagai **image reference** saat men-generate `PuroMitra`, `PuroDriver`, dan `Puro Web Admin`, **PLUS** gunakan Master Prompt masing-masing di bawah (semuanya sudah membawa blok `SHARED DESIGN SYSTEM` yang identik!).
4. **Catatan bahasa prompt:** Struktur instruksi ditulis dalam **bahasa Inggris** (karena Google Stitch menghasilkan layout & craft paling presisi dengan instruksi UI Inggris), sementara **seluruh teks UI, nama warung, jalan, kecamatan, dan nominal Rupiah ditulis dalam Bahasa Indonesia asli Purworejo** di dalam tanda kutip agar desain langsung realistis dan siap dipakai.

> **Tips Swapping Warna (Opsional):**
> - Secara default, keempat app memakai **desain sistem identik** (background `#F6F8F7`, kartu putih `#FFFFFF`, border hairline `#E4E7EC`, shadow lembut, radius `16–24px`, tipografi & ikon identik) dengan **aksen peran halus** (Pembeli: Hijau `#168A52`, Mitra: Ungu Manggis `#6D3BB3` + Hijau `#168A52`, Driver: Deep Forest `#101828` + Emas `#F5B82E` + Hijau `#168A52`, Admin: Sidebar Deep Forest `#0F2B1E` + Hijau `#168A52`).
> - Kalau ingin **PuroMitra & PuroDriver 100% Hijau `#168A52` sama persis seperti Puro Pembeli**, cukup ganti baris `Role Accent` di Master Prompt App 2 & 3 menjadi: `Use the exact same Emerald Green (#0F6D40 → #168A52 → #1FA062) curved header as the Buyer app.`

---

## APP 1: PURO (PEMBELI / BUYER APP) — Mode: Mobile

### 1A. Master Prompt — 4 Layar Utama (Paste Pertama Kali di Stitch)

```text
Design a modern, friendly, high-craft Southeast Asian local super-app mobile UI named "Puro" for Purworejo, Central Java, Indonesia (food delivery, local grocery/UMKM shopping, and instant parcel courier).

SHARED DESIGN SYSTEM (STRICT — MUST BE IDENTICAL ACROSS ALL PURO APPS):
- Visual Aesthetic: Clean, warm, approachable modern consumer super-app (inspired by refined Grab/Gojek/modern fintech polish — crisp cards, soft depth, zero clutter, generous breathing room).
- Color Palette:
  - Primary Emerald Green (Hijau Purworejo): #168A52 (Dark #0F663C, Mid #1FA062, Soft Tint #E8F6EE)
  - Secondary Royal Manggis Purple: #6D3BB3 (Soft Tint #F3ECFC)
  - Accent Purworejo Gold: #F5B82E (Soft Tint #FEF7E0, Amber #D97706)
  - Page Canvas Background: #F6F8F7
  - Card Surface: #FFFFFF with 1px solid #E4E7EC border and soft elevated shadow (0 4px 12px rgba(16, 24, 40, 0.06))
  - Text Ink: #101828 (headings), #1D2939 (body), #667085 (muted captions)
  - Semantic: Success #168A52, Danger #E11D48, Info #2563EB, WhatsApp #25D366
- Typography: Plus Jakarta Sans (clean geometric sans for UI & body) paired with Baloo 2 or friendly rounded bold weights for display headers & Rupiah prices with tabular numbers (Rp18.000).
- Shapes & Components: Curved emerald gradient hero header (#0F6D40 → #168A52 → #1FA062, bottom corners rounded 28px), rounded cards (16px–20px radius), pill chips & primary buttons (999px radius), clean 2px stroke outline/duotone icons, bottom navigation bar with 4 tabs ("Beranda", "Pesanan", "Bantuan", "Profil").
- Brand & Regulatory Rules: Original "puro" lowercase rounded wordmark (NO government shield logo). Never label fees as "Biaya Admin QRIS" — always use "Biaya Layanan Aplikasi". Use realistic Bahasa Indonesia copy and authentic Purworejo locations.

GENERATE THESE 4 CORE MOBILE SCREENS SIDE BY SIDE (390×844):

1. SCREEN 1 — BERANDA (HOME):
- Curved emerald gradient top header (#0F6D40 to #1FA062):
  - Top row: Location selector showing micro-label "ANTAR CEPAT · PURWOREJO" with gold flash icon, address "Rumah · Purworejo Kota ▾", right side shows wallet pill chip "Rp75rb" and notification bell with unread red dot.
  - Warm greeting headline: "Mau pesan apa hari ini?"
  - Integrated white pill search bar with placeholder 'Cari "dawet ireng", "sate", "clorot"...' and green filter icon button inside right.
- Promo hero card (deep green gradient #123D29 → #168A52): Gold pill tag "KOMISI UMKM CUMA 5%", title "Harga Warung Asli Purworejo!", subtitle "Antar cepat atau Self-Pickup bebas ongkir. Kode PUROHEMAT.", gold pill CTA "Pesan Sekarang →", appetizing Indonesian nasi goreng photo on right.
- Section "Layanan Puro" with badge "Wave 1 Aktif" + asymmetric Bento Grid:
  - Large left pastel green card (#E9F7EF): "PuroFood", subtitle "Kuliner & jajanan · 120+ warung", mini pill "Antar / Ambil".
  - Stacked right column: pastel purple card (#F3ECFC) "PuroMart — Pasar & oleh-oleh" + pastel gold card (#FEF7E0) "PuroKirim — Kurir instan lokal".
- Horizontal scrollable category pill chips: "Semua" (active emerald), "Kuliner", "Minuman", "Oleh-Oleh", "Sembako".
- Vertical list of nearby Purworejo UMKM store cards (white card, cover thumbnail, store avatar, title "Warung Bu Siti" & "Sate Winong Pak Slamet", star rating "4.9 (248)", distance "1.4 km · 14 mnt", green pill "Harga Warung Asli", purple pill "Bisa Self-Pickup").
- Floating emerald bottom cart pill bar ("2 item · Rp28.000 · Lihat Keranjang →") docked above the 4-tab bottom navigation bar.

2. SCREEN 2 — DETAIL TOKO & KATALOG MENU:
- Full-bleed food cover photo at top with floating circular white back, heart, and share buttons.
- Overlapping rounded white content sheet (top radius 24px): store avatar, "Warung Bu Siti", rating "★ 4.9 (248 ulasan) · 1.4 km", tagline "Dawet Ireng Jembut Kecabut & Nasi Goreng Kampung".
- Clean 3-column info strip: "Antar 14 mnt" | "Bisa Self-Pickup" | "08.00 – 21.30".
- Trust badges: "Halal & Higienis", "Komisi UMKM 5% · Harga Asli".
- Menu item cards with appetizing square food photos, title ("Nasi Goreng Kampung Telur", "Dawet Ireng Purworejo Asli", "Paket Hemat Nasgor + Dawet"), description, bold price ("Rp18.000", "Rp10.000"), and interactive emerald "+ Tambah" pill or "- 1 +" stepper control.
- Sticky bottom gold/emerald checkout bar: "2 item di keranjang · Rp28.000" + pill CTA "Checkout →".

3. SCREEN 3 — CHECKOUT (DELIVERY VS SELF-PICKUP):
- Clean white top bar "Checkout Pesanan".
- Prominent segmented toggle card at top: "Antar Driver" (active emerald) vs "Ambil Sendiri (Self-Pickup — Rp0 Ongkir)" (purple icon).
- Delivery address card: "Rumah · Jl. Ahmad Yani No. 14, Sindurjan, Purworejo Kota" with "Ubah" action button and geofence verified green badge "Zona Wave 1 Aktif".
- Order summary card with items, quantity steppers, and optional note input ("Catatan: tanpa sambal...").
- Voucher strip: applied gold-tinted pill "PUROHEMAT · Hemat Rp4.000".
- Payment method selector card:
  - "QRIS (Direkomendasikan)" selected with emerald radio & "Gratis MDR · Instan" badge
  - "E-Wallet (GoPay / ShopeePay / Dana)"
  - "Virtual Account Bank"
  - "Tunai / COD" with helper pill "Maks Rp50rb · WA Terverifikasi"
- Transparent price breakdown card: Subtotal Produk "Rp28.000", Ongkir (1.6 km) "Rp6.000", Biaya Layanan Aplikasi "Rp2.000", Diskon Voucher "-Rp4.000", Bold Total "Rp32.000".
- Sticky bottom bar with total and large pill button "Bayar Sekarang · Rp32.000".

4. SCREEN 4 — LIVE ORDER TRACKING (DELIVERY & SELF-PICKUP STATE):
- Top half: Clean minimalist vector map of Purworejo (Alun-Alun Purworejo, Jl. Ahmad Yani) showing curved green delivery route line, pulsing emerald driver motorcycle pin, store pin, and buyer house pin, plus floating ETA pill "Tiba dalam 9 menit".
- Bottom sheet card: Order ID "PURO-0048 · Sedang Diantar", horizontal 4-step tactile progress timeline ("Diterima" → "Disiapkan" → "Diantar" [active] → "Selesai").
- Driver profile card: Avatar, "Budi Santoso · ★ 4.9", motorcycle "Honda Beat · AA 4512 CL", quick circular action buttons for "Chat" (emerald) and "WhatsApp / Telepon".
- Secondary compact preview card below (or toggleable tab) showing the Self-Pickup state: warm gold-tinted card (#FEF7E0) displaying large bold 4-digit pickup PIN "4 8 2 9" with caption "Tunjukkan PIN ini ke kasir Warung Bu Siti saat mengambil pesanan".
```

---

### 1B. Follow-up Prompts — Layar Tambahan Puro Pembeli (Paste di Project Stitch yang Sama)

#### Follow-up 1: Splash, Onboarding, Login Google 1-Klik & Verifikasi WA Rp0 (`B-01`, `B-02`, `B-03`)
```text
Using the exact same Puro visual design system, colors (#168A52, #6D3BB3, #F5B82E, #F6F8F7 canvas), typography, and card style, generate 3 onboarding & authentication mobile screens:
1. ONBOARDING SLIDE: Friendly vector illustration of Purworejo local UMKM stall, happy courier, and customer; headline "Belanja Lokal Purworejo, Harga Tetap Ramah", subtitle "Komisi UMKM cuma 5%, ongkir adil untuk driver lokal, bisa Antar atau Ambil Sendiri.", progress dots, and emerald pill CTA "Mulai Sekarang".
2. LOGIN / DAFTAR: Clean white canvas with Puro logo mark at top, welcoming headline "Selamat datang di Puro", large primary button "Masuk dengan Google (1-Klik)" with Google icon, divider "atau", secondary clean email/password inputs, and link "Daftar dengan Email".
3. VERIFIKASI WHATSAPP Rp0: Friendly explanation card "Verifikasi Nomor WhatsApp Gratis", step badges ("1. Klik tombol di bawah" → "2. Kirim kode otomatis ke WA Resmi Puro" → "3. Akun & fitur COD langsung aktif"), code preview box "VERIFIKASI PURO-48291", large green WhatsApp CTA button (#25D366) "Kirim Kode via WhatsApp", and status indicator "Menunggu konfirmasi otomatis...".
```

#### Follow-up 2: Form PuroKirim (Kurir Instan) & Layar Pembayaran Midtrans QRIS (`B-08`, `B-09`)
```text
Using the exact same Puro visual design system, generate 2 mobile screens:
1. PUROKIRIM (INSTANT PARCEL COURIER): Top bar "PuroKirim · Kurir Instan", warm gold-tinted info banner (#FEF7E0) "Kirim Paket Cepat Se-Purworejo · Maks 12 km & 20 kg", interactive mini-map preview showing route from Purworejo Kota to Stasiun Kutoarjo, dual pickup/dropoff card with emerald dot ("Jemput: Jl. Ahmad Yani No. 14") and purple pin ("Tujuan: Stasiun Kutoarjo, Jl. P. Diponegoro"), sender & receiver name/phone fields, selectable parcel category pill chips ("Makanan / Kue" active, "Dokumen", "Pakaian", "Barang UMKM"), weight selector ("≤ 5 kg", "5–10 kg", "10–20 kg"), price breakdown card ("Ongkir 4.2 km: Rp11.500", "Biaya Layanan Aplikasi: Rp2.000", Total "Rp13.500"), and sticky pill CTA "Cari Driver Sekarang".
2. PEMBAYARAN MIDTRANS QRIS: Top bar "Pembayaran QRIS", gold countdown pill "Selesaikan dalam 14:32", crisp white QRIS card with standard QRIS header, large scannable QR code placeholder, merchant label "PURO PURWOREJO", bold amount "Rp32.000", secondary outline buttons "Simpan Gambar QR" & "Cek Status Pembayaran", and subtle collapsible instructions "Cara bayar via Mobile Banking / E-Wallet".
```

#### Follow-up 3: In-App Chat, Riwayat & Rating, Profil, dan Pusat Bantuan CS (`B-11`, `B-12`, `B-13`, `B-14`)
```text
Using the exact same Puro visual design system, generate 4 mobile screens:
1. IN-APP CHAT: Header showing driver avatar "Budi Santoso · Driver Puro", order chip "PURO-0048", phone/WA quick icons; chat bubbles (buyer emerald right, driver white card left) including an inline house landmark photo attachment ("Patokan rumah pagar hijau depan warung"), quick reply chips ("Sudah dekat?", "Titip di pagar ya", "Terima kasih"), and bottom input bar with camera & send buttons.
2. RIWAYAT ORDER & MODAL RATING: Segmented tabs "Aktif" & "Selesai", order history cards with thumbnail, status pill ("Selesai"), total price, and "Pesan Lagi" pill button; plus a clean overlay rating modal with separate 5-star selectors for "Penilaian Toko (Warung Bu Siti)" and "Penilaian Driver (Budi Santoso)", quick compliment tags ("Rasa Mantap", "Driver Ramah", "Cepat"), and emerald CTA "Kirim Ulasan".
3. PROFIL & ALAMAT: Emerald curved profile header with user avatar "Fito Pratama", phone number with green badge "WA Terverifikasi", saved addresses card ("Rumah", "Alun-Alun", "Kantor Kutoarjo"), menu list cards ("Voucher Saya", "Pusat Bantuan CS", "Kebijakan Privasi", "Syarat & Ketentuan"), and clean red-outlined compliance option "Hapus Akun" at bottom.
4. PUSAT BANTUAN & CS: Header "Pusat Bantuan Puro", search FAQ bar, quick category cards ("Pesanan Bermasalah", "Pembayaran & Refund", "Self-Pickup"), active support ticket card "CS-20261230-0105 · Sedang Ditangani", large emerald CTA "Live Chat CS In-App", and WhatsApp green button "Hubungi WhatsApp CS Resmi".
```

---

## APP 2: PUROMITRA (UMKM / MERCHANT APP) — Mode: Mobile

### 2A. Master Prompt — 4 Layar Utama (Paste Pertama Kali di Stitch)

```text
Design a modern, friendly, high-craft mobile app UI named "PuroMitra" — the UMKM Merchant & Cashier companion app for the "Puro" Purworejo local super-app ecosystem.

SHARED DESIGN SYSTEM (MUST MATCH PURO BUYER APP 100%):
- Visual Aesthetic: Exact same clean, approachable Southeast Asian super-app design grammar as the Puro Buyer app — curved gradient top header (bottom radius 28px), crisp white cards (#FFFFFF) on soft cool canvas (#F6F8F7), 1px solid #E4E7EC borders, soft diffused shadows (0 4px 12px rgba(16, 24, 40, 0.06)), rounded corners (16px–20px), pill buttons & status chips (999px), Plus Jakarta Sans + Baloo 2 tabular Rupiah typography, clean outline/duotone icons.
- Role Accent Harmony: Uses Royal Manggis Purple (#6D3BB3, dark gradient #4D2586 → #6D3BB3, soft tint #F3ECFC) as the merchant header & active tab identity so cashiers never confuse it with the Buyer app, paired with Puro Emerald Green (#168A52, tint #E8F6EE) for Open Store / Accept Order / Available Balance, Purworejo Gold (#F5B82E, tint #FEF7E0) for Self-Pickup PIN & revenue highlights, and Crimson (#E11D48) for Reject / Out-of-stock / Alerts.
- Bottom Navigation Bar (4 tabs): "Pesanan" (with live badge count), "Katalog", "Dompet", "Bantuan".
- Realistic Bahasa Indonesia UI copy for Purworejo UMKM ("Warung Bu Siti · Jl. Brigjen Katamso No. 21, Purworejo Kota").

GENERATE THESE 4 CORE MOBILE SCREENS SIDE BY SIDE (390×844):

1. SCREEN 1 — DASHBOARD PESANAN (HOME):
- Curved purple gradient header (#4D2586 → #6D3BB3):
  - Top row: Store avatar + "Warung Bu Siti" + "Purworejo Kota · Komisi 5%", notification bell on right.
  - Prominent elevated white Store Status Switch card overlapping header: Green glowing dot + bold "TOKO BUKA · Menerima Pesanan" with large tactile green toggle switch (ON) and subtitle "Jam operasional 08.00 – 21.30 WIB".
  - Compact 3-stat strip inside/below header: "Pesanan Hari Ini: 18" | "Omzet Bersih: Rp482.500" | "Rating: ★ 4.9".
- Horizontal pill filter tabs: "Baru Masuk (2)" (active purple with red pulse dot), "Disiapkan (1)", "Siap Diambil (1)", "Selesai (14)".
- Order cards list:
  - Card 1 (Incoming urgent highlight with soft gold border tint): Badge "BARU MASUK · 🔔", Order "PURO-0049 · Rina Wijaya", pills "Antar Driver" (green) & "Lunas QRIS" (blue), items "2× Nasi Goreng Kampung, 2× Dawet Ireng", transparent net breakdown "Kotor Rp56.000 · Bersih (-5%) Rp53.200", action buttons: outline red "Tolak" + solid emerald pill "Terima Pesanan".
  - Card 2 (Self-Pickup ready): Order "PURO-0048 · Fito Pratama", purple pill "Self-Pickup", items "1× Paket Hemat Nasgor + Dawet", gold pill CTA "Verifikasi PIN 4-Digit".

2. SCREEN 2 — DETAIL PESANAN & VERIFIKASI PIN SELF-PICKUP:
- Clean white header "Detail Pesanan · PURO-0048" with status badge "Siap Diambil".
- Customer & fulfillment info card: "Fito Pratama", purple badge "Ambil Sendiri (Self-Pickup)", "Lunas Non-Tunai (QRIS)", quick "Chat Pembeli" button.
- Itemized menu card with variant/notes ("1× Paket Hemat Nasgor + Dawet", note tag: "Catatan: es batu sedikit, sambal pisah").
- Clean earnings breakdown card: "Subtotal Produk: Rp26.000", "Komisi Puro (5%): -Rp1.300", bold emerald row "Pendapatan Bersih UMKM: Rp24.700".
- Prominent gold-tinted Verification Card (#FEF7E0): "Verifikasi Pengambilan Self-Pickup", 4 large crisp digit input boxes ("4", "8", "2", "9") for entering buyer's 4-digit PIN, and full-width emerald pill CTA "Konfirmasi Serah Terima".

3. SCREEN 3 — KELOLA KATALOG & STOK PRODUK:
- Clean header "Katalog Produk" with top-right purple pill "+ Tambah".
- Search bar "Cari menu atau produk..." + category filter chips ("Semua", "Makanan Berat", "Minuman Khas", "Bundling").
- Clean product list cards with square photo thumbnail, title ("Nasi Goreng Kampung Telur", "Dawet Ireng Purworejo Asli", "Bakmi Jawa Godhog"), price ("Rp18.000", "Rp10.000"), subtle sold badge "Terjual 23 hari ini", quick edit icon, and a prominent right-aligned green/gray toggle switch labeled "Tersedia" / "Habis" for instant 1-tap stock control.

4. SCREEN 4 — DOMPET SALDO DUAL-BALANCE & PENCAIRAN (WITHDRAW):
- Clean header "Dompet UMKM".
- Two crystal-clear side-by-side / stacked balance cards implementing transparent bank clearing:
  - Card 1 (Soft Gold/Amber tint #FEF7E0): Label "Saldo Tertahan (Pending)", bold amount "Rp158.000", info pill "Proses Kliring Midtrans", clear micro-copy: "Cair H+1 s/d H+2 hari kerja (Senin–Jumat) mengikuti jadwal kliring bank."
  - Card 2 (Emerald gradient card #0F663C → #168A52, white text): Label "Saldo Siap Tarik (Available)", large bold amount "Rp285.000", bank info "BRI •••• 53-4 a.n. Siti Aminah", bright gold pill CTA button "Tarik Saldo Sekarang →".
- Transaction ledger list ("Riwayat Mutasi · Transparan"):
  - Row 1: "Order PURO-0041 · Kotor Rp36.000 − 5%" → "+Rp34.200" with pill "Siap Tarik" (emerald)
  - Row 2: "Order PURO-0048 · Kotor Rp26.000 − 5%" → "+Rp24.700" with pill "Pending · Est. Besok" (amber)
  - Row 3: "Penarikan ke BRI •••• 53-4" → "-Rp420.000" with pill "Berhasil" (blue/green)
```

---

### 2B. Follow-up Prompts — Layar Tambahan PuroMitra (Paste di Project Stitch yang Sama)

#### Follow-up 1: Registrasi 3 Langkah UMKM & Status Verifikasi (`M-01`, `M-02`)
```text
Using the exact same PuroMitra design system (matching Puro Buyer app style with purple #6D3BB3 merchant accent), generate 2 mobile screens:
1. WIZARD PENDAFTARAN UMKM (3 LANGKAH): Top stepper bar showing "1. Data Toko & Peta" (active) → "2. Foto KTP & Warung" → "3. Rekening Pencairan"; form fields for "Nama Warung / Toko", category selector ("Kuliner / PuroFood", "Toko / PuroMart"), interactive Purworejo map pin picker with green geofence badge "Dalam Zona Wave 1 Purworejo", upload boxes with dashed borders for "Foto KTP Pemilik (Disimpan Privat)" and "Foto Tampak Depan Warung", and pill CTA "Lanjut ke Langkah 2".
2. STATUS VERIFIKASI MITRA: Friendly illustration & status card "Sedang Diverifikasi Admin Puro", status pill "PENDING VERIFICATION", vertical checklist ("Data Toko Lengkap ✓", "Dokumen KTP & Foto Diterima ✓", "Review Tim Purworejo (Maks 1×24 jam) ⏳"), and WhatsApp button "Tanya Progres via WA Admin".
```

#### Follow-up 2: Laporan Omzet, Tambah Produk Varian & Pusat Bantuan Mitra (`M-05b`, `M-07`, `M-08`)
```text
Using the exact same PuroMitra design system, generate 3 mobile screens:
1. TAMBAH PRODUK & VARIAN: Form with photo upload square, "Nama Produk", "Harga Jual (Rp)" with helper "Komisi cuma 5% — pasang harga warung asli!", category dropdown, toggle "Tersedia untuk Self-Pickup", and "Grup Varian / Topping" card ("Level Pedas: Tidak Pedas / Sedang / Pedas", "Topping: Telur Ceplok +Rp3.000"), sticky purple CTA "Simpan Produk".
2. LAPORAN OMZET & PENGATURAN TOKO: Period selector pills ("Harian", "Mingguan", "Bulanan"), clean emerald/purple bar chart of 7-day revenue ("Total Minggu Ini: Rp3.120.000 · 112 Order"), top-selling menu ranking list, store operational hours summary, linked bank account card, and red-outlined "Hapus Akun" link at bottom.
3. PUSAT BANTUAN & CS MITRA: Header "Bantuan PuroMitra", quick issue cards ("Order Bermasalah", "Jadwal Kliring & Withdraw", "Ubah Rekening / Data Toko"), active ticket status card, emerald button "Live Chat CS In-App", and WhatsApp green button "Hubungi CS Mitra Resmi".
```

---

## APP 3: PURODRIVER (DRIVER / KURIR APP) — Mode: Mobile

### 3A. Master Prompt — 4 Layar Utama (Paste Pertama Kali di Stitch)

```text
Design a modern, high-contrast, outdoor-readable mobile app UI named "PuroDriver" — the local courier & delivery driver companion app for the "Puro" Purworejo super-app ecosystem.

SHARED DESIGN SYSTEM (MUST MATCH PURO BUYER APP 100%):
- Visual Aesthetic: Exact same clean, modern Southeast Asian super-app layout grammar as Puro Buyer & PuroMitra — curved header (bottom radius 28px), crisp white cards (#FFFFFF) on soft canvas (#F6F8F7), 1px solid #E4E7EC borders, soft elevation shadows (0 4px 12px rgba(16, 24, 40, 0.06)), rounded cards (16px–20px), pill buttons (999px), Plus Jakarta Sans + Baloo 2 bold tabular numbers for Rupiah & timers, large thumb-friendly tap targets (minimum 48–56px height) designed for quick glances on a motorbike mount.
- Role Accent Harmony: Combines Deep Forest Ink (#101828 / #0F2B1E) + Purworejo Gold (#F5B82E, tint #FEF7E0) for high outdoor visibility and driver identity, with Puro Emerald Green (#168A52, tint #E8F6EE) for Online status, Radar & Accept Order CTA, Royal Purple (#6D3BB3) for PuroMart tags, and Crimson (#E11D48) for Emergency SOS / Reject / Low COD Deposit alerts.
- Bottom Navigation Bar (3 tabs): "Beranda", "Dompet", "Bantuan & Profil".
- Realistic Bahasa Indonesia copy for Purworejo ("Budi Santoso · Honda Beat AA 4512 CL · Alun-Alun Purworejo").

GENERATE THESE 4 CORE MOBILE SCREENS SIDE BY SIDE (390×844):

1. SCREEN 1 — BERANDA RADAR PETA & SAKLAR ONLINE/OFFLINE:
- Compact dark forest top bar (#101828) with driver avatar "Budi Santoso", rating pill "★ 4.95", plate "AA 4512 CL", and large tactile status pill toggle "● ONLINE" (glowing emerald green) vs "OFFLINE".
- Large clean vector radar map of Purworejo (Alun-Alun Purworejo, Pasar Baledono, Jl. Ahmad Yani) with soft gold demand hotspot circles ("ALUN-ALUN RAMAI"), pulsing emerald driver location pin, and floating top GPS pill "GPS Aktif · Radar Purworejo Kota".
- Elevated white Today's Performance summary card overlapping map bottom: 3 clean columns — "Order Hari Ini: 9" | "Pendapatan: Rp98.400" | "Deposit COD: Rp42.000" (with green safe badge).
- Quick status strip: "90% Ongkir Milik Driver · Auto-Offer Aktif", plus floating red-outlined quick SOS chip "Lapor Kendala".

2. SCREEN 2 — OVERLAY TAWARAN ORDER (AUTO-OFFER 30 DETIK):
- High-contrast full-screen incoming job modal designed for instant readability:
  - Top urgent banner in deep ink (#101828) with animated gold countdown progress bar and huge bold timer "24 dtk" + pill badges "PUROFOOD" (emerald) and "NON-TUNAI · QRIS" (blue) or "COD Rp36.000" (gold).
  - Big earnings hero block on soft emerald tint (#E8F6EE): label "ESTIMASI ONGKIR BERSIH (90%)" and huge bold tabular price "Rp10.800" with sub-badge "Total Jarak 3.4 km".
  - Clean route card with vertical connector dots:
    - Emerald dot — "Jemput (0.6 km): Warung Bu Siti · Jl. Brigjen Katamso No. 21"
    - Purple pin — "Antar (2.8 km): Jl. Ahmad Yani No. 14, Sindurjan (Rina Wijaya)"
  - Order quick summary: "2× Nasi Goreng Kampung, 2× Dawet Ireng".
  - Bottom huge dual action buttons: secondary muted outline "Tolak" (30% width) + massive solid Emerald Green pill button "TERIMA ORDER" (70% width).

3. SCREEN 3 — ORDER AKTIF (STEPPER + NAVIGASI + KONFIRMASI COD):
- Clean header "Order Aktif · PURO-0046" with red emergency shield icon "Kendala".
- Interactive Purworejo route map preview with prominent floating pill button "Buka Navigasi Google Maps ↗".
- Visual 4-step driver checklist stepper:
  - "1. Menuju Pickup ✓" → "2. Foto Bukti Pickup ✓" → "3. Tiba di Tujuan (Aktif)" → "4. Foto Serah Terima & Selesai".
- Prominent Gold-tinted COD Collection Banner (#FEF7E0 with amber border): "TAGIH UANG TUNAI (COD) KE PEMBELI", huge bold number "Rp38.000", micro-note "Potongan platform 10% + biaya layanan otomatis dipotong dari Deposit COD".
- Customer card: "Bagus Santoso · Jl. Tentara Pelajar No. 9", circular buttons "Chat In-App" (emerald) and "Telepon / WA".
- Huge bottom primary emerald pill button with camera icon: "Ambil Foto Bukti & Selesaikan".

4. SCREEN 4 — DOMPET DRIVER (3 KARTU TRANSPARAN):
- Clean header "Dompet PuroDriver".
- 3 crystal-clear financial cards (zero ambiguity):
  - Card 1 (Emerald gradient card): "Saldo Siap Tarik (Available)", large bold "Rp144.000", gold pill button "Tarik Saldo →".
  - Card 2 (Soft Gold tint #FEF7E0): "Saldo Tertahan (Pending)", bold "Rp57.600", caption "Hasil ongkir non-tunai (90%) cair H+1 s/d H+2 hari kerja (Senin–Jumat) mengikuti kliring bank."
  - Card 3 (White card with purple/ink accent): "Saldo Deposit COD", bold "Rp42.000", status badge "COD Aktif (Min. Rp10rb)", purple pill button "Top-Up Deposit".
- Clean weekly earnings mini bar chart ("Pendapatan 7 Hari · Rp762.000") + recent ledger rows showing "+Rp7.200 (90% Ongkir · PURO-0041)" and "-Rp2.800 (Potongan COD · PURO-0046)".
```

---

### 3B. Follow-up Prompts — Layar Tambahan PuroDriver (Paste di Project Stitch yang Sama)

#### Follow-up 1: Prominent Disclosure GPS Play Store & Pendaftaran KYC Driver (`D-01`, `D-02`)
```text
Using the exact same PuroDriver design system (matching Puro Buyer app style), generate 2 mobile screens:
1. PROMINENT DISCLOSURE GPS (GOOGLE PLAY COMPLIANCE): Clean full-screen modal with friendly location radar illustration, bold heading "Izinkan Lokasi Latar Belakang", clear Indonesian explanation card: "PuroDriver mengumpulkan data lokasi di latar belakang saat kamu mengaktifkan mode ONLINE agar sistem bisa menawarkan order terdekat dan pembeli dapat memantau pengantaran secara real-time, bahkan saat aplikasi diminimalkan.", reassurance bullet list ("Hanya aktif saat mode ONLINE", "Otomatis berhenti saat OFFLINE"), primary emerald pill CTA "Saya Mengerti & Izinkan", and secondary text link "Nanti Saja".
2. WIZARD DAFTAR DRIVER (3 LANGKAH): Stepper "1. Data Diri & Motor" → "2. Upload Dokumen KYC" (active) → "3. Rekening Bank"; structured upload cards with camera icons & privacy lock badge ("Disimpan di server privat") for "Foto KTP", "Selfie Memegang KTP", "Foto SIM C Aktif", "Foto STNK", and "Foto Motor (Plat Nomor Terlihat)", plus emerald CTA "Kirim Pendaftaran".
```

#### Follow-up 2: Riwayat Perjalanan & Pusat Bantuan Darurat di Jalan (`D-07`, `D-08`)
```text
Using the exact same PuroDriver design system, generate 2 mobile screens:
1. RIWAYAT PERJALANAN & PROFIL DRIVER: Driver profile header with photo, "Budi Santoso", rating "★ 4.95 · 342 Antar", vehicle card "Honda Beat · AA 4512 CL", list of completed trips showing service pill ("PuroFood", "PuroKirim"), route summary, net earnings "+Rp7.200", and bottom menu links ("Pusat Bantuan", "Kebijakan Privasi", red "Hapus Akun").
2. PUSAT BANTUAN & LAPOR KENDALA DARURAT: High-visibility emergency header "Bantuan Darurat Driver", quick 1-tap selectable incident cards ("Ban bocor / mogok di jalan", "Pembeli COD tidak merespons >10 menit", "Warung tutup mendadak", "Hujan deras / akses banjir"), order selector chip "PURO-0046", red/crimson urgent CTA "Kirim Alert Darurat ke Admin Dispatch", plus dual contact buttons: emerald "Live Chat CS In-App" and WhatsApp green "WA / Telepon CS Darurat".
```

---

## APP 4: PURO WEB ADMIN (`PURO COMMAND`) — Mode: Web (Desktop 1440×900)

### 4A. Master Prompt — 4 Layar Utama Operations & Finance (Paste Pertama Kali di Stitch)

```text
Design a modern, clean, ultra-clear SaaS Operations & Finance Web Admin Dashboard named "Puro Command" for managing the "Puro" local super-app ecosystem in Purworejo, Central Java, Indonesia (covering Puro Buyer, PuroMitra UMKM, and PuroDriver).

SHARED DESIGN SYSTEM (DESKTOP ADAPTATION OF PURO BUYER APP):
- Visual Aesthetic: Exact same clean, modern, trustworthy visual DNA as the Puro mobile apps translated to a high-craft desktop web SaaS (comparable to Linear/Stripe/Grab Ops polish — crisp white cards, soft depth, clear data hierarchy, tabular Rupiah numbers, zero clutter).
- Color Palette:
  - Sidebar Navigation: Deep Forest Green (#0F2B1E) with active emerald/gold highlight (#168A52 / #F5B82E), crisp white icons & labels, unread badge counters.
  - Main Workspace Canvas: #F6F8F7
  - Card Surface: #FFFFFF with 1px solid #E4E7EC border, 16px border radius, soft shadow (0 2px 10px rgba(16, 24, 40, 0.05))
  - Primary Emerald Green: #168A52 (primary buttons, online indicators, revenue charts)
  - Secondary Royal Manggis Purple: #6D3BB3 (UMKM / KYC / Self-Pickup tags)
  - Accent Purworejo Gold: #F5B82E (settlement batch, COD, highlight badges)
  - Danger Crimson: #E11D48 (urgent NEEDS_ADMIN_DISPATCH alerts, emergency CS tickets)
  - Text Ink: #101828, Body #1D2939, Muted #667085
- Typography: Plus Jakarta Sans + Baloo 2 bold for KPI numbers & page titles, strict tabular-nums for all Rupiah amounts and metrics.
- Persistent Left Sidebar (248px width): Brand mark "Puro Command · Ops Center Purworejo" + 10 organized nav items: "Overview KPI", "Live Fleet Map", "Live Orders", "Manual Dispatch (2)", "Verifikasi KYC (3)", "Settlement Midtrans", "Antrean Withdraw (2)", "Geofencing & Tarif", "Promo & Audit Log", "Helpdesk CS (2)".

GENERATE THESE 4 CORE DESKTOP WEB SCREENS (1440×900):

1. SCREEN 1 — OVERVIEW KPI & ANALYTICS DASHBOARD:
- Top bar: Page title "Overview Operasional · Purworejo", live status pill "● Sistem Normal · Wave 1 Aktif", date filter "Hari Ini (30 Des 2026)", and admin avatar.
- Top red-tinted Urgent Alert Banner (dismissible/actionable): "⚠ 2 Order butuh Manual Dispatch & 1 Tiket Darurat Driver (Ban Bocor di Simpang Bayan)" with quick button "Tangani Sekarang →".
- 4 KPI Stat Cards in a 4-column grid:
  1. "Order Hari Ini": "148 Order" (+18% green badge · 112 Food, 24 Mart, 12 Kirim)
  2. "GMV Hari Ini": "Rp5.840.000" (Komisi 5% UMKM + 10% Driver + Fee)
  3. "Pendapatan Bersih Puro": "Rp612.400" (Emerald highlight)
  4. "Armada & Mitra Aktif": "22 Driver Online · 46 UMKM Buka"
- Main 2-column chart section:
  - Left (65%): Smooth dual-line/area chart "Tren Order & GMV 7 Hari Terakhir" in Emerald Green (#168A52) & Gold (#F5B82E).
  - Right (35%): Donut/bar breakdown "Komposisi Layanan & Pembayaran" (QRIS 76%, COD 18%, VA/E-Wallet 6%).
- Bottom compact split row: "Antrean Perlu Tindakan" (3 pending KYC, 2 withdraw requests) + "Order Terbaru Live".

2. SCREEN 2 — LIVE FLEET MAP PURWOREJO & MANUAL DISPATCH FALLBACK:
- Split 2-column workspace (65% interactive map left, 35% action panel right):
  - Left Map Card: Clean stylized vector map of Kabupaten Purworejo showing active Wave 1 corridor polygons (Purworejo Kota, Banyuurip, Bayan, Kutoarjo) shaded in soft emerald, live green scooter pins for online drivers ("Budi Santoso — Idle", "Dimas Setiawan — 400m"), blue delivery routes, and a pulsing red alert pin at Simpang Bayan ("Hendra — Kendala Ban Bocor · PURO-0045").
  - Right Panel — "Manual Dispatch & Fallback Queue":
    - Highlighted red-bordered card for order "PURO-0049 · NEEDS_ADMIN_DISPATCH" (Auto-offer timeout 3 menit · Warung Bu Siti → Sindurjan · Ongkir Rp8.000).
    - Recommended nearest online drivers list with distance & deposit status: "Dimas Setiawan (0.4 km · Online · Deposit Rp55rb)" + solid emerald button "Assign Driver", and secondary red outline "Force Cancel & Refund".

3. SCREEN 3 — ANTREAN VERIFIKASI KYC MITRA (UMKM & DRIVER):
- Clean segmented tabs: "Semua Pending (3)", "UMKM Baru (2)" (purple badge), "Driver Baru (1)" (gold badge), "Riwayat".
- Master-detail 2-column layout:
  - Left table/list of applicants: "Warung Soto Sapi Pak Parman (UMKM · Purworejo Kota)", "Wahyu Hidayat (Driver · Kutoarjo · AA 7741 KL)", "Bakpia & Geblek Mbak Yuni (UMKM · Bayan)".
  - Right KYC Inspector Drawer/Card: Applicant summary, NIK & bank details, security badge "🔒 Private Bucket · Presigned URL berlaku 04:42", crisp thumbnail grid of KYC photos ("Foto KTP", "Selfie KTP", "SIM C", "STNK", "Foto Motor") with zoom icons, rejection reason dropdown/input, red outline button "Tolak (+ Alasan)", and solid emerald button "Setujui & Aktifkan Mitra".

4. SCREEN 4 — KEUANGAN: SETTLEMENT BATCH MIDTRANS & ANTREAN WITHDRAW:
- Clean 2-tab finance view (showing both modules clearly in a split or tabbed dashboard):
  - Top Finance Summary Strip (3 cards): "Total Saldo Tertahan (Pending Mitra): Rp4.280.000" (gold tint) | "Total Saldo Siap Tarik (Available): Rp1.920.000" (emerald tint) | "Mode Pelepasan: Manual Batch Kliring H+1–H+2".
  - Section A — "Batch Settlement Midtrans (Kliring Bank)": Table of Midtrans `PAID` orders awaiting bank settlement ("Batch #STL-20261230 · 42 Transaksi · Total Dana Masuk Bank Rp1.640.000"), with prominent gold/emerald CTA button "Konfirmasi Dana Cair ke Bank (Pindahkan Pending → Available)".
  - Section B — "Antrean Withdraw Harian (UMKM & Driver)": Top-right button "Export CSV BI-FAST / Flip", clean data table with columns (Mitra, Role Badge, Rekening Tujuan, Nominal, Status, Aksi):
    - "Warung Bu Siti" | Purple `UMKM` | "BRI 3049-01-0218-53-4" | "Rp285.000" | Amber `DIMINTA` | "Upload Bukti & Tandai Lunas"
    - "Budi Santoso" | Gold `DRIVER` | "BPD Jateng 2-034-8821-0" | "Rp144.000" | Amber `DIMINTA` | "Upload Bukti & Tandai Lunas"
    - "Sate Winong Pak Slamet" | Purple `UMKM` | "BRI •••• 12-1" | "Rp420.000" | Green `BERHASIL · TR-889120`
```

---

### 4B. Follow-up Prompts — Layar Tambahan Puro Web Admin (Paste di Project Stitch yang Sama)

#### Follow-up 1: Geofencing 16 Kecamatan Purworejo & Pengaturan Tarif Dinamis (`A-07`)
```text
Using the exact same Puro Command Web Admin design system (Deep Forest sidebar #0F2B1E, #F6F8F7 canvas, crisp white cards, emerald #168A52 primary), generate a Desktop Web Screen (1440×900) for GEOFENCING & PENGATURAN TARIF:
- Left Column (55%) — "Geofencing Kabupaten Purworejo (16 Kecamatan)":
  - Interactive stylized district polygon map highlighting 4 active emerald Wave 1 zones ("Purworejo Kota", "Banyuurip", "Bayan", "Kutoarjo") and 12 inactive light-gray Wave 2 zones ("Loano", "Gebang", "Purwodadi", "Kemiri", "Bagelen", "Butuh", "Grabag", "Ngombol", "Kaligesing", "Pituruh", "Bruno", "Bener").
  - Compact 2-column district toggle grid below map with instant ON/OFF green switches per kecamatan and note "Pembeli seluruh Purworejo tetap bisa pesan Self-Pickup ke UMKM aktif".
- Right Column (45%) — "Pengaturan Tarif & Komisi Dinamis (SystemConfig)":
  - Structured clean form inputs with Rp / % units and instant preview badge:
    - "Komisi UMKM (%)": 5%
    - "Potongan Ongkir Driver (%)": 10%
    - "Biaya Layanan Aplikasi — Delivery": Rp2.000
    - "Biaya Layanan Aplikasi — Self-Pickup": Rp1.000
    - "Ongkir Dasar (2 km pertama)": Rp6.000 & "Tarif per km berikutnya": Rp2.500
    - "Batas Maksimal COD": Rp50.000 & "Jarak Antar Maksimal": 12 km
    - "Settlement Release Mode": Dropdown ("MANUAL_SETTLEMENT_BATCH — H+1–H+2 Hari Kerja" vs "INSTANT_RELEASE")
  - Emerald primary button "Simpan Konfigurasi Tarif" + subtle note "Perubahan hanya berlaku untuk order baru (snapshot order lama tetap aman)".
```

#### Follow-up 2: Helpdesk & Live Chat CS Inbox, Live Order Table & Login Admin (`A-01`, `A-04`, `A-09`)
```text
Using the exact same Puro Command Web Admin design system, generate 3 Desktop Web Screens (1440×900):
1. HELPDESK & LIVE CHAT CS INBOX: 3-column support workspace — Left column: filterable ticket list ("OPEN", "URGENT", "RESOLVED") showing red urgent badge on "CS-20261230-0102 · Driver · Ban bocor Jl. Bayan (PURO-0045)" and "CS-20261230-0105 · Pembeli · Dawet kurang 1 gelas"; Center column: real-time Live Chat CS thread with photo evidence preview and quick-reply composer; Right column: linked Order Context Card ("PURO-0045 · Warung Bu Siti · Budi Santoso") + quick admin action buttons ("Oper ke Driver Lain", "Proses Refund", "Blokir Fitur COD Pembeli", "Tandai Selesai / RESOLVED").
2. LIVE ORDER MONITOR TABLE: Top filter bar (Search kode/pelanggan/toko, Service chips "Semua / PuroFood / PuroMart / PuroKirim", Status dropdown), full-width crisp table with columns (Kode Order, Layanan, Pelanggan, UMKM, Driver, Metode Bayar, Total, Status Pill, Aksi Detail), plus a clean modal overlay showing complete Order State Machine audit timeline.
3. LOGIN ADMIN PURO COMMAND: Split-screen or centered crisp elevated white card on subtle deep forest/emerald background, Puro Command logo, "Masuk ke Panel Operasional Purworejo", Email & Password fields, optional 6-digit 2FA security code field, emerald CTA "Masuk Dashboard", and subtle footer "Akses khusus tim operasional internal Puro".
```

---

## Bonus: Opsional — Variasi Gaya "Softy Tactile Purworejo" (Jika Ingin Eksperimen di Stitch)

Kalau suatu saat ingin mencoba versi **Softy Neo-Brutalist** (seperti gaya Landing Page `puro.id` di `packages/ui-softy`) di Google Stitch, cukup tambahkan 3 baris ini ke blok `SHARED DESIGN SYSTEM` di atas:

```text
- Tactile Softy Override: Give every main card, CTA button, and badge a crisp 2px solid #172620 border and zero-blur hard offset drop shadow (0 4px 0 #172620 on buttons, 0 5px 0 #172620 on cards). Use Baloo 2 ExtraBold for headings/prices and Nunito for body copy, with soft pastel surfaces (#EAF7F0, #F3ECFC, #FEF6D8).
```
