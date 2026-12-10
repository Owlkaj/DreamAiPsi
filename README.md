# DreamPsi

DreamPsi adalah aplikasi web mandiri berbasis PWA dalam bahasa Indonesia untuk pendampingan refleksi psikologis harian. Aplikasi ini menghadirkan ruang refleksi malam untuk menenangkan pikiran menjelang tidur (*Bedtime Sanctuary*) serta ruang tinjauan pola emosi pada siang hari (*Sunlit Sanctuary*).

Alur percakapan dan refleksinya mengacu pada kerangka psikologi berbasis bukti, termasuk CBT ringan, ACT, Motivational Interviewing (MI), SFBT, *bedtime cognitive offloading* (Scullin et al., 2018), *constructive worry* (Carney & Waters, 2006), serta *Three Good Things* (Seligman et al., 2005). Seluruh data sensitif pengguna disimpan secara lokal dengan enkripsi per kolom menggunakan `AES-256-GCM`.

> **Batasan klinis dan layanan darurat:** DreamPsi adalah pendamping refleksi berbasis AI, bukan psikolog klinis berizin menurut UU No. 23 Tahun 2022 dan Kode Etik HIMPSI. Sistem ini tidak memberikan diagnosis medis maupun saran obat. Jika Anda menghadapi kondisi krisis atau darurat di Indonesia, hubungi Kemenkes Healing 119 pada `119 ext. 8`, kunjungi [healing119.id](https://www.healing119.id/), atau akses layanan IGD melalui `119`.

## Gambaran fitur

### Tiga persona pendamping

Pengguna dapat memilih satu dari tiga persona pendamping secara langsung di layar utama sesuai kenyamanan komunikasi mereka.

| Persona | Mode | Karakter komunikasi |
| :--- | :--- | :--- |
| Lara | `friend` (bawaan) | Teman dekat sebaya yang akrab, santai, dan setara. |
| Nirmala | `partner` | Pasangan perempuan yang hangat dan suportif, disertai pagar etis untuk mencegah ketergantungan emosional. |
| Baskara | `elder` | Sosok lebih tua yang tenang, sabar, dan membumi tanpa nada menggurui. |

### Percakapan reflektif siklus R-E-N

Setiap giliran balasan mengikuti siklus R-E-N (refleksi emosi, bantuan berpikir berfriksi rendah, dan satu pertanyaan lanjutan yang spesifik serta bervariasi). Sistem memilih modalitas percakapan secara adaptif sesuai konteks pesan, mulai dari `rapport_warmup`, `low_friction_scaffolding`, `mi_oars`, `cbt_reframe`, `socratic_discovery`, `act_defusion`, `sfbt_scaling`, `bedtime_offload`, `constructive_worry`, hingga `wind_down`. Gaya bahasanya dijaga tetap natural agar terhindar dari klise motivator, pertanyaan bertumpuk, dan kecenderungan asal menyetujui pengguna (*sycophancy*).

### Refleksi cepat 30 detik dan Rak Besok

Pengguna yang sedang lelah dapat mengisi refleksi cepat melalui pad sentuh empat kuadran emosi (*Penuh & Gelisah*, *Lega & Hangat*, *Lelah & Berat*, dan *Lelah & Tenang*), indikator kesiapan tidur, serta catatan opsional *1 Hal Baik Hari Ini*. Tersedia pula panel *Taruh di Rak Besok* untuk menitipkan 1 hingga 3 rencana keesokan hari agar pikiran lebih ringan sebelum tidur.

### Pustaka Buku Lipat 3D dan verifikasi rujukan

Halaman `/science` menampilkan antarmuka buku interaktif berisi 38 rujukan ilmiah terkurasi dalam Golden Evidence KB lengkap dengan PMID, DOI, ringkasan bahasa Indonesia, dan batasan studi. Sistem juga mendukung pencarian langsung ke NCBI PubMed E-utilities API serta laci *"Mengapa ini membantu"* di setiap sesi percakapan.

### Peta pola mingguan, formulasi kasus, dan asesmen mandiri

Halaman `/insights` merangkum catatan tujuh hari terakhir melalui kurva Bézier dan narasi mingguan tanpa tekanan angka *streak*. Saat sesi ditutup, sistem menyusun draf *Peta Pola Saya* (pemicu stres berulang, pola pikir, faktor pelindung, dan nilai diri ACT) yang dapat disunting dan dikonfirmasi pengguna. Halaman ini juga menyediakan instrumen refleksi mandiri nondiagnostik PHQ-9 dan GAD-7 dengan pengaman mutlak: skor PHQ-9 butir 9 di atas nol langsung memunculkan kartu krisis `119`.

### Atmosfer siang dan malam serta notifikasi proaktif

Tampilan aplikasi menyesuaikan waktu lokal secara otomatis, yaitu *Sunlit Sanctuary* pada pukul 06.00 hingga 17.59 dan *Twilight Sanctuary* pada pukul 18.00 hingga 05.59, dengan sakelar manual `Auto`, `Siang`, dan `Malam`. Palet warna memenuhi kontras WCAG AA dan seluruh animasi berhenti penuh saat `prefers-reduced-motion` aktif. Penjadwal latar belakang APScheduler mengirim pengingat Web Push VAPID satu kali sehari sesuai jam tidur pilihan pengguna, dan menawarkan jeda pengingat otomatis apabila beberapa hari terlewati.

## Arsitektur sistem

```mermaid
flowchart TB
    Web["Frontend Web & PWA (Next.js 16, React 19, Tailwind CSS 4)"]
    Web <-->|"REST JSON API"| Router

    subgraph API["Backend FastAPI (apps/api)"]
        Router["FastAPI REST Routers (/api/*)"]
        GatePre["Safety Gate Penyaringan Awal (C-SSRS Level 0/1/2)"]
        Companion["Orkestrasi Agen (Companion, Personas, Summarizer, Reviewer)"]
        LLM["Router LLM Modular (Antigravity SDK / Kompatibel OpenAI / Fallback)"]
        GatePost["Audit Keluaran & Verifikasi Rujukan"]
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

### Alur pemrosesan pesan

Permintaan pada endpoint `POST /api/chat` melewati lima tahap berurutan:

1. Safety Gate menjalankan penyaringan awal berbasis struktur C-SSRS (bahasa Indonesia dan Inggris) untuk menetapkan tingkat risiko `0` (normal), `1` (distres tinggi), atau `2` (krisis akut).
2. Pada tingkat risiko `2`, sistem melewati model bahasa sepenuhnya dan mengembalikan respons aman beserta `CrisisCard` resmi Kemenkes Healing 119 (`119 ext. 8`).
3. Pada tingkat risiko `0` atau `1`, sistem memilih modalitas percakapan serta menyertakan karakter persona aktif, memori episodik terenkripsi, dan riwayat obrolan terbaru.
4. Router LLM meneruskan permintaan ke `google-antigravity` SDK, endpoint kompatibel OpenAI, atau beralih ke fallback terstruktur lokal apabila kredensial model belum dikonfigurasi.
5. Audit keluaran memblokir klaim diagnosis medis, saran obat, kalimat ketergantungan emosional, serta tautan atau pengenal sitasi yang belum terverifikasi, lalu melampirkan rujukan valid dari Golden Evidence KB sebelum menyimpan seluruh pesan secara terenkripsi ke SQLite.

## Keamanan, privasi, dan kepatuhan UU PDP

Rancangan penyimpanan dan pengiriman data di DreamPsi mengacu pada prinsip perlindungan data pribadi dalam UU PDP No. 27 Tahun 2022.

| Aspek | Implementasi |
| :--- | :--- |
| Enkripsi penyimpanan lokal | `FieldCipher` mengenkripsi pesan chat, catatan harian, item Rak Besok, memori episodik, formulasi kasus, hasil asesmen, email pengingat, langganan Web Push, dan kunci API LLM dengan `AES-256-GCM` serta derivasi `HKDF-SHA256` dari kunci 256 bit di `data/.master.key` atau `DREAMPSI_MASTER_KEY`. |
| Privasi layar kunci | Muatan notifikasi Web Push hanya berisi sapaan netral atas nama persona aktif tanpa istilah klinis, cuplikan percakapan, atau nama asli pengguna. |
| Hak subjek data | Endpoint `GET /api/privacy/export` mengunduh seluruh data dalam format JSON atau ringkasan Markdown untuk konsultasi psikolog, sedangkan `DELETE /api/privacy/purge` menghapus permanen seluruh data lokal. |
| Isolasi eksekusi AI | Integrasi bawaan `google-antigravity` memakai `BuiltinTools.none()`, `AgentBehavior.MINIMAL`, dan `policy.deny_all()` sehingga model tidak memiliki akses eksekusi alat sistem. |

## Teknologi yang digunakan

| Lapisan | Teknologi |
| :--- | :--- |
| Frontend web dan PWA | Next.js 16.5, React 19.3, TypeScript 5, Tailwind CSS 4, `lucide-react`, Service Worker, Web App Manifest |
| Backend API | Python 3.11+ (diuji pada Python 3.14), FastAPI, Uvicorn, SQLAlchemy 2, Pydantic Settings |
| Layanan AI dan LLM | `google-antigravity` SDK (bawaan), adapter `openai_compatible` melalui `httpx`, fallback terstruktur lokal |
| Keamanan dan kriptografi | `cryptography` (`AES-256-GCM` dan `HKDF-SHA256`), Safety Gate C-SSRS, audit keluaran |
| Penjadwalan dan notifikasi | APScheduler (`AsyncIOScheduler`), `pywebpush`, `py-vapid` |
| Basis data | SQLite lokal terenkripsi (`data/dreampsi.db`, kompatibel membaca `data/nania.db` bila tersedia) serta opsi PostgreSQL melalui `DATABASE_URL` |
| Pengujian dan kualitas kode | `pytest`, TypeScript (`tsc --noEmit`), ESLint |

## Instalasi dan menjalankan secara lokal

Pastikan sistem Anda memiliki Python 3.11 atau lebih baru (diuji pada Python 3.14), Node.js 20+, npm, dan Git.

### 1. Kloning repositori

```bash
git clone https://github.com/Owlkaj/DreamAiPsi.git
cd DreamAiPsi
```

### 2. Pengaturan backend

Pada Windows (PowerShell):

```powershell
Set-Location apps\api
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Pada macOS atau Linux:

```bash
cd apps/api
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env
```

### 3. Pengaturan frontend

```bash
cd apps/web
npm install
npm run build
```

Perintah `npm run build` diperlukan apabila Anda menjalankan aplikasi di Windows menggunakan skrip `start-dreampsi.ps1`.

### 4. Menjalankan aplikasi

#### Skrip cepat Windows

Jalankan perintah berikut dari direktori root proyek untuk menyalakan backend di `http://127.0.0.1:8000` (health check pada `/api/health`) serta frontend di `http://localhost:3000` dan membukanya otomatis di peramban:

```powershell
powershell -ExecutionPolicy Bypass -File .\start-dreampsi.ps1
```

Tekan `Enter` di jendela PowerShell untuk menghentikan kedua server.

#### Mode pengembangan manual

Buka dua terminal terpisah pada sistem operasi apa pun:

1. Jalankan backend FastAPI di `apps/api`:

   ```bash
   cd apps/api
   # Windows: .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   .venv/bin/python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```

2. Jalankan server pengembangan Next.js di `apps/web`:

   ```bash
   cd apps/web
   npm run dev
   ```

## Konfigurasi AI dan variabel lingkungan

DreamPsi mendukung tiga mode operasi AI yang dapat dipilih melalui halaman Pengaturan (`/settings`) atau berkas `apps/api/.env`:

1. Mode Antigravity SDK (`LLM_MODE=antigravity`, bawaan). Isi kunci Gemini API pada halaman `/settings`, atau tetapkan `GEMINI_API_KEY` (atau variabel Vertex AI `GOOGLE_CLOUD_PROJECT` dan `GOOGLE_CLOUD_LOCATION`) pada `apps/api/.env`.
2. Mode endpoint kompatibel OpenAI (`LLM_MODE=openai_compatible`). Atur `LLM_BASE_URL` (misalnya Ollama lokal, OpenRouter, vLLM, atau gateway lokal), `LLM_MODEL`, dan `LLM_API_KEY` bila diperlukan.
3. Mode fallback terstruktur lokal. Jika kunci API atau endpoint belum tersedia, seluruh alur aplikasi tetap berjalan menggunakan respons terstruktur berbasis siklus R-E-N.

### Variabel lingkungan utama

Templat konfigurasi lengkap tersedia pada [`apps/api/.env.example`](apps/api/.env.example).

| Variabel | Bawaan | Keterangan |
| :--- | :--- | :--- |
| `DREAMPSI_HOST`, `DREAMPSI_PORT` | `127.0.0.1`, `8000` | Alamat host dan port backend FastAPI |
| `DREAMPSI_DATA_DIR` | `./data` (root proyek) | Direktori basis data SQLite, `.master.key`, dan `.vapid_keys.json` |
| `DREAMPSI_MASTER_KEY` | Dibuat otomatis | Kunci `AES-256-GCM` (64 karakter hex atau 32 byte base64); dibuat otomatis di `data/.master.key` bila dikosongkan |
| `DATABASE_URL` | SQLite lokal | Opsional; isi string koneksi PostgreSQL (misalnya `postgresql+psycopg://...`) untuk deployment server |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Daftar origin frontend yang diizinkan |
| `LLM_MODE` | `antigravity` | Mode penyedia LLM (`antigravity` atau `openai_compatible`) |
| `GEMINI_API_KEY` | Kosong | Kunci API untuk mode `antigravity` |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | `""`, `""`, `gemini-4-hydrogen` | Endpoint dasar, kunci API, dan nama model LLM |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Dibuat otomatis | Kunci Web Push VAPID; dibuat otomatis di `data/.vapid_keys.json` bila dikosongkan |
| `DREAMPSI_ENABLE_SCHEDULER` | `true` | Mengaktifkan penjadwal pengingat malam harian |
| `DREAMPSI_TIMEZONE` | `Asia/Jakarta` | Zona waktu bawaan pengguna |

Pada frontend (`apps/web`), variabel `NEXT_PUBLIC_API_URL` menentukan alamat backend tujuan dengan nilai bawaan `http://localhost:8000`.

## Halaman aplikasi dan ringkasan API

### Rute halaman web

| Rute | Fungsi |
| :--- | :--- |
| `/` dan `/checkin/tonight` | Layar utama (Bedtime dan Sunlit Sanctuary) berisi pemilih tiga persona, Kompas Emosi empat kuadran, ruang percakapan R-E-N, panel *Taruh di Rak Besok*, dan laci dasar ilmiah sesi |
| `/insights` | Peta Pola berisi narasi mingguan, kurva Bézier tujuh hari, *Peta Pola Saya* (formulasi kasus kolaboratif), dan akordeon asesmen mandiri PHQ-9 serta GAD-7 |
| `/science` | Pustaka Buku Lipat 3D untuk membaca 38 rujukan ilmiah terkurasi dan mencari artikel langsung di NCBI PubMed |
| `/settings` | Pengaturan jadwal malam, mode atmosfer, koneksi AI (`antigravity` atau `openai_compatible`), notifikasi Web Push atau email, manajemen memori, ekspor data, dan hapus permanen UU PDP |

### Ringkasan endpoint backend

Spesifikasi skema dan payload lengkap terdokumentasi di [`docs/api-contract.md`](docs/api-contract.md).

| Kelompok endpoint | Kegunaan |
| :--- | :--- |
| `GET /api/health` | Status server, kesiapan LLM, jumlah referensi KB, dan status scheduler |
| `GET` dan `PUT /api/profile` | Profil lokal, persetujuan UU PDP, jadwal refleksi malam, persona, dan pengaturan LLM |
| `GET /api/checkin/tonight`, `POST /api/checkin/quick`, `/api/checkin/offload` | Refleksi cepat 30 detik, sapaan malam, jeda pengingat otomatis, dan pengelolaan item Rak Besok |
| `GET` dan `POST /api/sessions`, `POST /api/chat`, `POST /api/sessions/{id}/close` | Manajemen sesi jurnal, chat melalui Safety Gate dan Router LLM, serta ekstraksi memori saat sesi ditutup |
| `GET` dan `PUT /api/formulation`, `GET` dan `DELETE /api/memories` | *Peta Pola Saya* dan daftar memori episodik yang dapat ditinjau atau dihapus pengguna |
| `GET` dan `POST /api/insights/weekly`, `GET` dan `POST /api/assessments` | Tinjauan pola mingguan dan asesmen mandiri PHQ-9 serta GAD-7 |
| `GET /api/references`, `GET /api/references/search` | Katalog Golden Evidence KB dan pencarian langsung NCBI PubMed |
| `GET /api/push/vapid-public-key`, `POST /api/push/subscribe`, `POST /api/push/test` | Pengaturan Web Push PWA dengan muatan layar kunci netral privasi |
| `GET /api/privacy/export`, `DELETE /api/privacy/purge` | Ekspor data (`json` atau `markdown`) dan penghapusan permanen seluruh data lokal |

## Struktur proyek dan dokumentasi

```text
DreamAiPSi/
├── apps/
│   ├── api/                        # Backend Python FastAPI
│   │   ├── agents/                 # Companion R-E-N, Personas, Summarizer, Reviewer, Evidence Verifier
│   │   ├── app/                    # Konfigurasi, model SQLAlchemy, router REST, lifespan
│   │   ├── crypto/                 # Enkripsi AES-256-GCM dan HKDF-SHA256
│   │   ├── llm/                    # Router serta adapter Antigravity SDK, OpenAI, dan fallback lokal
│   │   ├── safety/                 # Safety Gate penyaringan awal C-SSRS dan audit keluaran
│   │   ├── scheduler/              # APScheduler malam dan Web Push VAPID
│   │   ├── tests/                  # Suite pytest (safety, privasi, persona, asesmen, alur kerja)
│   │   ├── .env.example
│   │   └── requirements.txt
│   └── web/                        # Frontend Next.js dan PWA
│       ├── public/                 # Aset lukisan Siang/Malam, ikon PWA, service worker
│       └── src/                    # Halaman App Router, komponen Sanctuary, Buku 3D, klien API
├── packages/
│   └── clinical-kb/
│       └── verified_references.json # 38 rujukan ilmiah psikologi terverifikasi
├── docs/
│   ├── api-contract.md             # Kontrak endpoint REST frontend dan backend
│   ├── prd-ai-psikolog-pribadi.md  # PRD dan landasan riset psikologi berbasis bukti
│   ├── clinical-conversation-playbook.md # Playbook siklus percakapan R-E-N
│   └── natural-voice-guide.md      # Panduan gaya bahasa natural bahasa Indonesia
├── data/                           # Direktori runtime (diabaikan Git): SQLite terenkripsi dan kunci lokal
├── PRODUCT.md                      # Ringkasan visi produk dan interaksi inti
├── DESIGN.md                       # Sistem desain Botanical Crescent Sanctuary (Siang dan Malam)
├── start-dreampsi.ps1              # Skrip peluncur satu klik Windows
└── README.md
```

Pada runtime lokal tanpa `DATABASE_URL` khusus, backend menyimpan data di `data/dreampsi.db`, atau otomatis menggunakan `data/nania.db` apabila berkas riwayat lama tersebut sudah tersedia.

### Dokumen pendukung

| Dokumen | Cakupan |
| :--- | :--- |
| [`PRODUCT.md`](PRODUCT.md) | Tujuan produk, target pengguna, dan interaksi inti DreamPsi |
| [`DESIGN.md`](DESIGN.md) | Token warna WCAG AA Siang dan Malam, tipografi, arsitektur layar, serta sistem animasi |
| [`docs/api-contract.md`](docs/api-contract.md) | Spesifikasi lengkap skema JSON dan endpoint REST API |
| [`docs/prd-ai-psikolog-pribadi.md`](docs/prd-ai-psikolog-pribadi.md) | PRD dan landasan riset psikologi klinis |
| [`docs/clinical-conversation-playbook.md`](docs/clinical-conversation-playbook.md) | Playbook siklus percakapan R-E-N |
| [`docs/natural-voice-guide.md`](docs/natural-voice-guide.md) | Panduan gaya bahasa natural bahasa Indonesia |

## Pengujian dan validasi

Jalankan suite pengujian backend dari direktori `apps/api`:

```powershell
Set-Location apps\api
.\.venv\Scripts\python.exe -m pytest -v
```

Pada macOS atau Linux, ganti jalur interpreter menjadi `.venv/bin/python -m pytest -v`.

Jalankan pemeriksaan tipe, lint, dan build frontend dari direktori `apps/web`:

```powershell
Set-Location apps\web
npx tsc --noEmit
npm run lint
npm run build
```
