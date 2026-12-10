# DreamPsi — AI Pendamping Refleksi Berbasis Ilmu Psikologi

> **Transparansi:** DreamPsi adalah pendamping refleksi diri berbasis riset psikologi (CBT, ACT, MI, *bedtime cognitive offloading*), **bukan** psikolog klinis berizin dan tidak memberikan diagnosis medis. Untuk kondisi krisis di Indonesia, hubungi **Kemenkes Healing 119 (`119 ext. 8`)** atau [healing119.id](https://www.healing119.id/).

## Menjalankan di Komputer Lokal

Jalankan satu perintah ini di PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File "D:\DreamAiPSi\start-dreampsi.ps1"
```

Skrip akan menyalakan:
- **Backend FastAPI** di `http://127.0.0.1:8000`
- **Frontend Web + PWA** di `http://localhost:3000` (otomatis terbuka di browser)

## Mengaktifkan Koneksi AI Penuh

Secara *default*, **DreamPsi** langsung berjalan di mode **Antigravity SDK** (`google-antigravity`, mode aman tanpa tool). Agar jawaban generatif penuh aktif (bukan mode *fallback* terstruktur):

1. **Mode Antigravity SDK (Default):** Buka halaman **Pengaturan (`/settings`)** di web DreamPsi lalu masukkan **Gemini API Key** (atau set `GEMINI_API_KEY` / kredensial Vertex AI di `D:\DreamAiPSi\apps\api\.env`).
2. **Mode OpenAI-Compatible Endpoint (Alternatif):** Di halaman **Pengaturan (`/settings`)**, ubah mode ke `openai_compatible`, lalu isi **Base URL** (mis. Ollama lokal, OpenRouter, atau gateway lokal), **Model**, dan **API Key** bila diperlukan.

## Struktur Proyek (`D:\DreamAiPSi`)

- `docs/redesign-dreampsi/` — PRD UI/UX, spesifikasi desain WCAG AA, aset Botanical Crescent Crest, ekspor FigCraft, dan prototipe alur klik
- `docs/api-contract.md` — Kontrak API frontend ↔ backend
- `packages/clinical-kb/verified_references.json` — Katalog 38 rujukan ilmiah terverifikasi (ditambah pencarian live NCBI PubMed)
- `apps/api/` — Backend FastAPI, enkripsi AES-256-GCM, Safety Gate C-SSRS, Evidence Verifier + PubMed, 3 persona (Nirmala / Lara / Baskara), Scheduler & Web Push
- `apps/web/` — Aplikasi web Next.js + PWA tema Siang & Malam dengan Pustaka Buku Lipat 3D
- `data/` — Database SQLite lokal terenkripsi (`data/nania.db` otomatis dipakai untuk kompatibilitas riwayat lama, atau `dreampsi.db` untuk instalasi baru) dan kunci enkripsi lokal (`.master.key`) — diabaikan oleh Git

## Pengujian Backend & Frontend

Backend:
```powershell
Set-Location "D:\DreamAiPSi\apps\api"
.\.venv\Scripts\python.exe -m pytest -v
```

Frontend:
```powershell
Set-Location "D:\DreamAiPSi\apps\web"
npx tsc --noEmit
npm run lint
npm run build
```
