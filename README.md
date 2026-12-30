# Puro — Ekosistem Super-App Lokal Kabupaten Purworejo

> **Brand Family:** **Puro** (Pembeli: *PuroFood · PuroMart · PuroKirim*) · **PuroMitra** (UMKM) · **PuroDriver** (Driver) · **Puro Web** (Landing Page `Softy` + Dashboard Admin & Helpdesk CS)  
> **Wilayah Layanan:** Khusus Kabupaten Purworejo (Wave 1: Purworejo Kota, Banyuurip, Bayan, Kutoarjo)

## Peta Dokumen & Folder Penting

| Kategori | File | Kegunaan |
| :--- | :--- | :--- |
| **Produk & Checklist** | [PRD-Purworejo-Hub.md](./PRD-Purworejo-Hub.md) · [CHECKLIST-PERSIAPAN.md](./CHECKLIST-PERSIAPAN.md) | Spesifikasi produk lengkap & checklist kerja manual tim |
| **AI Agent Constitution** | [AGENTS.md](./AGENTS.md) | Aturan keras monorepo, finansial ledger, keamanan KYC, & Play Store |
| **Arsitektur Teknis** | [docs/schema.prisma](./docs/schema.prisma) · [docs/API-AND-STATE-MACHINE.md](./docs/API-AND-STATE-MACHINE.md) · [docs/SCREEN-FLOW.md](./docs/SCREEN-FLOW.md) | Skema PostgreSQL+PostGIS, kontrak API/WebSocket, & daftar layar |
| **Branding `Softy`** | [assets/branding/BRAND-GUIDELINES.md](./assets/branding/BRAND-GUIDELINES.md) | 3 Icon Play Store (`512×512`), Feature Graphic (`1024×500`), Stiker UMKM |
| **Legal Play Store** | [docs/legal/PRIVACY-POLICY.md](./docs/legal/PRIVACY-POLICY.md) · [TERMS-OF-SERVICE.md](./docs/legal/TERMS-OF-SERVICE.md) · [DELETE-ACCOUNT-GUIDE.md](./docs/legal/DELETE-ACCOUNT-GUIDE.md) | Teks siap pasang di `/privacy`, `/terms`, & `/delete-account` |
| **Operasional & Lapangan** | [docs/ops/SOP-MITRA-DAN-CS.md](./docs/ops/SOP-MITRA-DAN-CS.md) · [TEMPLATE-REKRUTMEN-PURWOREJO.md](./docs/ops/TEMPLATE-REKRUTMEN-PURWOREJO.md) | SOP Mitra/CS/Keuangan & template WA rekrutmen UMKM/Driver/Tester |
| **Server & Infra** | [infra/SERVER-SETUP-GUIDE.md](./infra/SERVER-SETUP-GUIDE.md) · [infra/docker-compose.yml](./infra/docker-compose.yml) | PostgreSQL+PostGIS, Redis, MinIO, OSRM Jateng (Rp0), Caddy HTTPS, Backup |
| **Shared Packages** | `packages/shared` · `packages/ui-softy` | Single Source of Truth (Zod, kalkulator Rupiah, state machine, token Softy) |

## Quick Commands (Local Dev)
```bash
npm install        # atau pnpm install
npm run typecheck  # Verifikasi TypeScript strict seluruh workspace
npm run test       # Jalankan unit test kalkulator tarif, COD & state machine
```
