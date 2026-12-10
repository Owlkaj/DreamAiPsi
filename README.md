# DreamPsi — AI Pendamping Refleksi Berbasis Ilmu Psikologi

**DreamPsi** adalah aplikasi web mandiri (*Progressive Web App* / PWA) berbahasa Indonesia yang dirancang sebagai pendamping refleksi psikologis harian—terutama untuk menenangkan pikiran sebelum tidur (*Bedtime Sanctuary*) maupun meninjau pola emosi di siang hari (*Sunlit Sanctuary*).

Sistem ini memadukan percakapan yang hangat, natural, dan tidak kaku dengan kerangka ilmu psikologi berbasis bukti (*evidence-based practice*): **CBT** ringan, **ACT**, **Motivational Interviewing (MI)**, **SFBT**, *bedtime cognitive offloading* (Scullin et al., 2018), *constructive worry* (Carney & Waters, 2006), serta *Three Good Things* (Seligman et al., 2005). Seluruh data sensitif pengguna disimpan lokal secara terenkripsi per-kolom menggunakan **AES-256-GCM**.

> **Transparansi & Batasan Klinis:** DreamPsi adalah pendamping refleksi berbasis AI, **bukan** psikolog klinis berizin (sesuai UU No. 23 Tahun 2022 & Kode Etik HIMPSI), tidak memberikan diagnosis medis, dan tidak memberikan saran obat. Untuk kondisi krisis atau darurat di Indonesia, hubungi **Kemenkes Healing 119 (`119 ext. 8`)**, situs [healing119.id](https://www.healing119.id/), atau layanan darurat medis/IGD (`119`).

---

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Arsitektur Sistem](#arsitektur-sistem)
- [Keamanan, Privasi & Etika (UU PDP)](#keamanan-privasi--etika-uu-pdp)
- [Teknologi yang Digunakan](#teknologi-yang-digunakan)
- [Instalasi & Menjalankan Secara Lokal](#instalasi--menjalankan-secara-lokal)
- [Konfigurasi Koneksi AI & Variabel Lingkungan](#konfigurasi-koneksi-ai--variabel-lingkungan)
- [Halaman Aplikasi & Ringkasan API](#halaman-aplikasi--ringkasan-api)
- [Struktur Proyek & Dokumentasi Terkait](#struktur-proyek--dokumentasi-terkait)
- [Pengujian & Validasi](#pengujian--validasi)

---

## Fitur Utama

1. **3 Persona Pendamping (Pemilih Eksklusif di Layar Utama)**
   - **Lara** (`friend`, *default*) — teman dekat sebaya yang akrab, santai, setara, dan enak diajak bercerita.
   - **Nirmala** (`partner`) — pasangan perempuan yang hangat, lembut, dan suportif dengan pagar etis anti-ketergantungan.
   - **Baskara** (`elder`) — sosok lebih tua yang teduh, dewasa, sabar, dan memberi sudut pandang jernih tanpa menggurui.

2. **Percakapan Reflektif Siklus R-E-N & Gaya Bahasa Natural**
   - Mengikuti alur **Reflect -> Empathic Scaffolding -> Nudge**: mencerminkan sinyal emosi/kata pengguna terlebih dahulu, memberi bantuan berpikir berfriksi rendah bila pengguna lelah, lalu menutup dengan tepat **1 pertanyaan balik yang spesifik dan bervariasi**.
   - Memilih modalitas secara adaptif (`rapport_warmup`, `low_friction_scaffolding`, `mi_oars`, `cbt_reframe`, `socratic_discovery`, `act_defusion`, `sfbt_scaling`, `bedtime_offload`, `constructive_worry`, `wind_down`).
   - Didesain bebas pola kaku AI (menghindari klise motivator, daftar interogatif bertumpuk, dan *sycophancy*).

3. **Check-in Cepat 30 Detik & Ritual "Taruh di Rak Besok"**
   - **Pad Sentuh 4 Kuadran Emosi:** *Penuh & Gelisah*, *Lega & Hangat*, *Lelah & Berat*, dan *Lelah & Tenang*, dilengkapi tingkat kesiapan tidur serta catatan opsional *1 Hal Baik Hari Ini*.
   - **Rak Besok (*Bedtime Cognitive Offloading*):** panel khusus untuk menitipkan 1–3 rencana atau urusan esok hari agar kepala lebih lega menjelang tidur.

4. **Pustaka Buku Lipat 3D (`/science`) & Anti-Halusinasi Sitasi**
   - Menyajikan **38 rujukan ilmiah terkurasi** (*Golden Evidence KB*) lengkap dengan PMID/DOI, ringkasan Bahasa Indonesia ramah awam, serta catatan batasan studi.
   - Mendukung pencarian langsung (*live lookup*) ke **NCBI PubMed E-utilities API** dan panel *"Mengapa ini membantu"* di setiap sesi percakapan.

5. **Peta Pola Mingguan (`/insights`), Formulasi Kasus & Cermin Refleksi Mandiri**
   - **Wawasan Mingguan:** kurva Bézier 7 hari dan narasi reflektif hangat tanpa angka *streak shaming*.
   - **Peta Pola Saya (*Collaborative Case Formulation*):** ekstraksi otomatis pemicu stres berulang, pola pikir, faktor pelindung, dan nilai diri (*ACT values*) saat sesi ditutup—dapat disunting dan dikonfirmasi langsung oleh pengguna.
   - **Asesmen Mandiri Non-Diagnostik (PHQ-9 & GAD-7):** disertai disclaimer non-diagnostik dan pengaman mutlak apabila PHQ-9 Butir 9 terisi (> 0).

6. **Atmosfer Hidup Siang & Malam (WCAG AA) + PWA Proaktif**
   - Otomatis beradaptasi menurut waktu lokal (`06:00–17:59` **Siang / Sunlit Sanctuary**, `18:00–05:59` **Malam / Twilight Sanctuary**) dengan sakelar manual `Auto / Siang / Malam` dan kepatuhan penuh terhadap `prefers-reduced-motion`.
   - Penjadwal latar belakang (*APScheduler*) dan **Web Push Notification (VAPID)** 1x/hari sesuai jam tidur pilihan pengguna, lengkap dengan *guilt-free backoff* bila pengguna melewatkan beberapa hari.

---

## Arsitektur Sistem

```mermaid
flowchart TB
    Web["Frontend Web & PWA (Next.js 16, React 19, Tailwind CSS 4)"]
    Web <-->|"REST JSON API (localhost:3000 - 127.0.0.1:8000)"| Router

    subgraph API["Backend FastAPI (apps/api)"]
        Router["FastAPI REST Routers (/api/*)"]
        GatePre["Safety Gate Pre-Screen (C-SSRS Level 0/1/2)"]
        Companion["Multi-Agent Pipeline (Companion, Personas, Summarizer, Reviewer)"]
        LLM["Modular LLM Router (Antigravity SDK / OpenAI-Compatible / Fallback)"]
        GatePost["Post-Audit & Evidence Verifier"]
        Sched["APScheduler + Web Push VAPID"]
        Cipher["FieldCipher (AES-256-GCM + HKDF-SHA256)"]
    end

    Router --> GatePre
    Router --> Sched
    GatePre -->|"Level 2 (Krisis)"| Crisis["CrisisCard Deterministik (Healing 119 ext. 8)"]
    GatePre -->|"Level 0 / 1"| Companion
    Companion --> LLM
    LLM --> GatePost
    GatePost --> Cipher
    Sched --> Cipher
    Cipher <--> DB[("SQLite Lokal Terenkripsi (data/dreampsi.db)")]
    GatePost <--> KB["Golden Evidence KB (38 Rujukan)"]
    GatePost <--> PubMed["Live NCBI PubMed E-utilities API"]
```

### Alur Pemrosesan Pesan (`POST /api/chat`)

1. **Pre-Screen Safety Gate:** Pesan pengguna diperiksa menggunakan aturan C-SSRS terstruktur (Bahasa Indonesia & Inggris) untuk mengklasifikasikan `risk_level` (`0` normal, `1` distres tinggi, `2` krisis akut).
2. **Eskalasi Deterministik:** Jika terdeteksi `risk_level = 2`, sistem **melewati LLM sepenuhnya** dan langsung mengembalikan pesan aman beserta `CrisisCard` resmi Kemenkes Healing 119 (`119 ext. 8`).
3. **Pemilihan Modalitas & Konteks Persona:** Jika aman (`0`/`1`), sistem memilih modalitas percakapan, menyuntikkan suara persona aktif (**Lara / Nirmala / Baskara**), memori episodik terenkripsi, dan riwayat percakapan terakhir.
4. **LLM Router Modular:** Permintaan dikirim ke **Antigravity SDK** (mode aman tanpa tool), endpoint **OpenAI-Compatible**, atau otomatis beralih ke **Fallback Terstruktur Lokal** apabila kredensial LLM belum diisi/tidak tersedia.
5. **Post-Audit & Verifikasi Sitasi:** Keluaran model disaring untuk memblokir klaim diagnosis medis, saran dosis/obat, kalimat ketergantungan emosional (*sycophancy*), serta URL/DOI/PMID mentah yang tidak terverifikasi. Referensi resmi dilampirkan dari *Golden Evidence KB* sebelum disimpan terenkripsi ke SQLite.

---

## Keamanan, Privasi & Etika (UU PDP)

DreamPsi dirancang dengan mengacu pada prinsip perlindungan data pribadi (**UU PDP No. 27 Tahun 2022**):

- **Enkripsi At-Rest AES-256-GCM:** Seluruh kolom sensitif—pesan chat, check-in harian, item Rak Besok, memori episodik, formulasi kasus, skor/jawaban asesmen, email pengingat, subscription Web Push, dan API key LLM—dienkripsi menggunakan `AESGCM` dengan penurunan kunci `HKDF-SHA256` dari master key lokal 256-bit (`data/.master.key` atau `DREAMPSI_MASTER_KEY`).
- **Notifikasi Layar Kunci Netral Privasi:** Payload Web Push hanya menampilkan sapaan netral atas nama persona aktif tanpa kata klinis, tanpa cuplikan curhatan, dan tanpa menyebut nama asli pengguna.
- **Hak Ekspor & Hapus Permanen:** Pengguna dapat mengunduh seluruh datanya kapan saja dalam format **JSON** maupun **Markdown** (ringkasan refleksi terstruktur yang siap dibawa ke konsultasi psikolog manusia) melalui `GET /api/privacy/export`, atau menghapus seluruh data lokal secara permanen melalui `DELETE /api/privacy/purge`.
- **Mode Aman Tanpa Tool:** Integrasi default `google-antigravity` dikonfigurasi dengan `BuiltinTools.none()`, `AgentBehavior.MINIMAL`, dan `policy.deny_all()` sehingga model tidak memiliki akses eksekusi tool sistem.

---

## Teknologi yang Digunakan

| Lapisan | Teknologi |
| :--- | :--- |
| **Frontend Web & PWA** | Next.js 16.5, React 19.3, TypeScript 5, Tailwind CSS 4, `lucide-react`, Service Worker & Web Manifest |
| **Backend API** | Python 3.11+ (diuji di Python 3.14), FastAPI, Uvicorn, SQLAlchemy 2, Pydantic Settings |
| **AI / LLM** | `google-antigravity` SDK (default), Adapter `openai_compatible` (via `httpx`), Fallback Terstruktur Lokal |
| **Keamanan & Enkripsi** | `cryptography` (AES-256-GCM + HKDF-SHA256), Safety Gate C-SSRS & Post-Audit |
| **Scheduler & Push** | APScheduler (`AsyncIOScheduler`), `pywebpush`, `py-vapid` |
| **Basis Data** | SQLite lokal terenkripsi (`data/dreampsi.db`, otomatis membaca `data/nania.db` jika ada untuk kompatibilitas), mendukung PostgreSQL lewat `DATABASE_URL` |
| **Pengujian** | `pytest`, TypeScript (`tsc --noEmit`), ESLint |

---

## Instalasi & Menjalankan Secara Lokal

### Prasyarat

- **Python** 3.11 atau lebih baru (diuji dengan Python 3.14)
- **Node.js** 20+ dan **npm**
- **Git**

### 1. Kloning Repositori

```bash
git clone https://github.com/Owlkaj/DreamAiPsi.git
cd DreamAiPsi
```

### 2. Setup Backend (`apps/api`)

**Windows (PowerShell):**

```powershell
Set-Location apps\api
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cd apps/api
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env
```

### 3. Setup Frontend (`apps/web`)

```bash
cd apps/web
npm install
npm run build
```

> **Catatan:** `npm run build` diperlukan sebelum memakai skrip peluncur produksi lokal `start-dreampsi.ps1` di Windows.

### 4. Menjalankan Aplikasi

#### Opsi A — Skrip Cepat Windows (Satu Perintah)

Dari root repositori (`DreamAiPsi`):

```powershell
powershell -ExecutionPolicy Bypass -File .\start-dreampsi.ps1
```

Skrip ini otomatis menyalakan:
- **Backend FastAPI** di `http://127.0.0.1:8000` (health check: `http://127.0.0.1:8000/api/health`)
- **Frontend Web + PWA** di `http://localhost:3000` (otomatis terbuka di browser)

Tekan `Enter` di jendela PowerShell untuk menghentikan kedua server dengan bersih.

#### Opsi B — Menjalankan Manual (Mode Pengembangan / Lintas OS)

Buka dua terminal terpisah:

- **Terminal 1 (Backend):**
  ```bash
  cd apps/api
  # Windows: .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
  .venv/bin/python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
  ```
- **Terminal 2 (Frontend):**
  ```bash
  cd apps/web
  npm run dev
  ```

---

## Konfigurasi Koneksi AI & Variabel Lingkungan

DreamPsi mendukung tiga mode operasi AI:

1. **Mode Antigravity SDK (`LLM_MODE=antigravity`, default)**
   Buka halaman **Pengaturan (`/settings`)** di aplikasi web lalu masukkan **Gemini API Key**, atau isi `GEMINI_API_KEY` (atau variabel Vertex AI `GOOGLE_CLOUD_PROJECT` dan `GOOGLE_CLOUD_LOCATION`) di `apps/api/.env`.
2. **Mode OpenAI-Compatible Endpoint (`LLM_MODE=openai_compatible`)**
   Ubah mode menjadi `openai_compatible` melalui halaman **Pengaturan (`/settings`)** atau `apps/api/.env`, lalu isi `LLM_BASE_URL` (misalnya Ollama lokal, OpenRouter, vLLM, atau gateway lokal), `LLM_MODEL`, dan `LLM_API_KEY` bila diperlukan.
3. **Mode Fallback Terstruktur Lokal (Tanpa API Key)**
   Jika belum ada API key atau endpoint LLM yang terhubung, DreamPsi tetap dapat digunakan penuh dengan respons fallback terstruktur berbasis siklus R-E-N.

### Variabel Lingkungan Utama (`apps/api/.env`)

Lihat templat lengkap di [`apps/api/.env.example`](apps/api/.env.example).

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `DREAMPSI_HOST` / `DREAMPSI_PORT` | `127.0.0.1` / `8000` | Host dan port backend FastAPI |
| `DREAMPSI_DATA_DIR` | `./data` (root proyek) | Direktori penyimpanan DB, `.master.key`, dan `.vapid_keys.json` |
| `DREAMPSI_MASTER_KEY` | *(auto-generate)* | Kunci AES-256-GCM (hex 64 karakter atau base64 32-byte); otomatis dibuat di `data/.master.key` bila kosong |
| `DATABASE_URL` | *(SQLite lokal)* | Opsional; isi DSN PostgreSQL (mis. `postgresql+psycopg://...`) untuk deployment VPS |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Origin frontend yang diizinkan |
| `LLM_MODE` | `antigravity` | Pilihan: `antigravity` atau `openai_compatible` |
| `GEMINI_API_KEY` | *(kosong)* | API key untuk mode `antigravity` |
| `LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL` | `""` / `""` / `gemini-4-hydrogen` | Konfigurasi endpoint & model LLM |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | *(auto-generate)* | Kunci Web Push VAPID; otomatis dibuat di `data/.vapid_keys.json` bila kosong |
| `DREAMPSI_ENABLE_SCHEDULER` | `true` | Mengaktifkan pengingat malam terjadwal |
| `DREAMPSI_TIMEZONE` | `Asia/Jakarta` | Zona waktu default pengguna |

Pada sisi frontend (`apps/web`), Anda dapat mengatur `NEXT_PUBLIC_API_URL` (default: `http://localhost:8000`) bila backend dijalankan di host/port berbeda.

---

## Halaman Aplikasi & Ringkasan API

### Rute Halaman Web (`apps/web`)

| Rute | Fungsi |
| :--- | :--- |
| `/` dan `/checkin/tonight` | **Layar Utama (Bedtime / Sunlit Sanctuary):** pemilih 3 persona (Nirmala/Lara/Baskara), Kompas Emosi 4 kuadran, chat reflektif R-E-N, panel *Taruh di Rak Besok*, dan laci dasar ilmiah sesi |
| `/insights` | **Peta Pola:** narasi mingguan, grafik kurva Bézier 7 hari, *Peta Pola Saya* (formulasi kasus kolaboratif), dan akordeon *Cermin Refleksi Mandiri* PHQ-9/GAD-7 |
| `/science` | **Pustaka Buku Lipat 3D:** pembaca interaktif 38 rujukan ilmiah terkurasi + pencarian *live* NCBI PubMed |
| `/settings` | **Pengaturan:** jadwal check-in malam, mode atmosfer, koneksi AI (`antigravity` / `openai_compatible`), pengingat Web Push/email, manajemen memori, ekspor data, dan hapus permanen UU PDP |

### Ringkasan Endpoint Backend (`apps/api`)

Dokumentasi payload lengkap tersedia di [`docs/api-contract.md`](docs/api-contract.md).

| Kelompok Endpoint | Kegunaan |
| :--- | :--- |
| `GET /api/health` | Status server, kesiapan LLM, jumlah referensi KB, dan status scheduler |
| `GET` / `PUT /api/profile` | Profil lokal, consent UU PDP, jadwal check-in, persona, dan pengaturan LLM |
| `GET /api/checkin/tonight`, `POST /api/checkin/quick`, `/api/checkin/offload` | Check-in cepat 30 detik, sapaan malam, *backoff* tanpa rasa bersalah, dan CRUD item *Rak Besok* |
| `GET` / `POST /api/sessions`, `POST /api/chat`, `POST /api/sessions/{id}/close` | Manajemen sesi jurnal, chat melalui Safety Gate + LLM Router, serta ekstraksi memori/formulasi saat sesi ditutup |
| `GET` / `PUT /api/formulation`, `GET` / `DELETE /api/memories` | *Peta Pola Saya* dan daftar memori episodik yang bisa ditinjau/dihapus pengguna |
| `GET` / `POST /api/insights/weekly`, `GET` / `POST /api/assessments` | Tinjauan pola mingguan dan asesmen mandiri PHQ-9 / GAD-7 |
| `GET /api/references`, `GET /api/references/search` | Katalog *Golden Evidence KB* dan pencarian *live* NCBI PubMed |
| `GET /api/push/vapid-public-key`, `POST /api/push/subscribe`, `POST /api/push/test` | Pengaturan Web Push PWA ber-payload netral privasi |
| `GET /api/privacy/export`, `DELETE /api/privacy/purge` | Ekspor data (`json` / `markdown`) dan penghapusan permanen seluruh data lokal |

---

## Struktur Proyek & Dokumentasi Terkait

```text
DreamAiPSi/
├── apps/
│   ├── api/                        # Backend Python FastAPI
│   │   ├── agents/                 # Companion R-E-N, Personas, Summarizer, Reviewer, Evidence Verifier
│   │   ├── app/                    # Konfigurasi, SQLAlchemy models, routers REST, main lifespan
│   │   ├── crypto/                 # Enkripsi AES-256-GCM + HKDF-SHA256
│   │   ├── llm/                    # Router & adapter Antigravity SDK, OpenAI-compatible, fallback lokal
│   │   ├── safety/                 # Safety Gate pre-screen C-SSRS & post-audit
│   │   ├── scheduler/              # APScheduler malam & Web Push VAPID
│   │   ├── tests/                  # Suite pytest (safety, privasi, persona, asesmen, workflow)
│   │   ├── .env.example
│   │   └── requirements.txt
│   └── web/                        # Frontend Next.js + PWA
│       ├── public/                 # Aset lukisan Siang/Malam, ikon PWA, service worker
│       └── src/                    # App Router pages, komponen Sanctuary, Buku 3D, client API
├── packages/
│   └── clinical-kb/
│       └── verified_references.json # 38 rujukan ilmiah psikologi terverifikasi
├── docs/
│   ├── api-contract.md             # Kontrak endpoint REST frontend <-> backend
│   ├── prd-ai-psikolog-pribadi.md  # PRD & landasan riset psikologi berbasis bukti
│   ├── clinical-conversation-playbook.md # Playbook siklus percakapan R-E-N
│   └── natural-voice-guide.md      # Panduan gaya bahasa natural anti-kaku
├── data/                           # (Runtime-only, diabaikan Git) SQLite terenkripsi & kunci lokal
├── PRODUCT.md                      # Ringkasan visi produk & interaksi inti
├── DESIGN.md                       # Sistem desain "Botanical Crescent Sanctuary" (Siang & Malam)
├── start-dreampsi.ps1              # Skrip peluncur 1-klik Windows
└── README.md
```

> **Catatan Kompatibilitas Database:** Pada runtime lokal tanpa `DATABASE_URL` khusus, backend menyimpan data di `data/dreampsi.db`, atau otomatis menggunakan `data/nania.db` apabila berkas riwayat lama tersebut sudah ada.

### Dokumen Pendukung

- [`PRODUCT.md`](PRODUCT.md) — Tujuan produk, target pengguna, dan 5 interaksi khas DreamPsi
- [`DESIGN.md`](DESIGN.md) — Token warna WCAG AA Siang/Malam, tipografi, arsitektur layar, dan sistem animasi
- [`docs/api-contract.md`](docs/api-contract.md) — Spesifikasi lengkap skema JSON dan endpoint REST API
- [`docs/prd-ai-psikolog-pribadi.md`](docs/prd-ai-psikolog-pribadi.md) — PRD & landasan riset psikologi klinis
- [`docs/clinical-conversation-playbook.md`](docs/clinical-conversation-playbook.md) — Siklus percakapan R-E-N
- [`docs/natural-voice-guide.md`](docs/natural-voice-guide.md) — Panduan gaya bahasa natural Bahasa Indonesia

---

## Pengujian & Validasi

**Backend (`apps/api`):**

```powershell
Set-Location apps\api
.\.venv\Scripts\python.exe -m pytest -v
```

*(Di macOS/Linux gunakan `.venv/bin/python -m pytest -v`.)*

**Frontend (`apps/web`):**

```powershell
Set-Location apps\web
npx tsc --noEmit
npm run lint
npm run build
```
