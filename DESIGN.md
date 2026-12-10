# DESIGN.md — DreamPsi ("Botanical Crescent Sanctuary: Day & Night Worlds")

> **Status:** Terverifikasi melalui audit desain **morales**, prototipe alur klik **Devano**, dan implementasi penuh di `apps/web`.
> **Identitas Brand:** Merek tunggal **DreamPsi** dengan logo Konsep A **Botanical Crescent Crest** (sabit hangat memeluk dua helai daun membentuk siluet $\Psi$). Nama persona (**Nirmala / Lara / Baskara**) adalah mode teman bicara yang dipilih eksklusif di Layar Utama.

---

## 1. Visual World & Dual Atmosphere (Siang & Malam Beranimasi)

DreamPsi hidup mengikuti ritme waktu pengguna (**Auto** mengikuti jam lokal `06:00–17:59` = **Siang / Sunlit Sanctuary**, `18:00–05:59` = **Malam / Twilight Sanctuary**, ditambah sakelar manual tenang `Auto / Siang / Malam` di desktop dan pil siklus `>= 44x44px` di mobile).

Perubahan Siang ↔ Malam meliputi:
- **Karya Latar Bespoke (`apps/web/public/art/`)**:
  - **Malam (`night-sanctuary.jpg`):** Lukisan cat air senja-malam yang tenang dengan lapisan langit beranimasi **bulan sabit bercahaya lembut**, **bintang berkelip & konstelasi halus**, kunang-kunang keemasan, kabut napas lembut, serta siluet ranting dedaunan yang bergoyang pelan.
  - **Siang (`day-sanctuary.jpg`):** Lukisan nuansa cahaya pagi menembus tirai linen tipis dengan lapisan **matahari hangat bersinar berputar pelan**, berkas cahaya pagi diagonal, bayangan daun sage yang bergoyang pelan, serta partikel debu cahaya.
- **Lapisan Keterbacaan (*Atmospheric Veil*):** Gradasi `--veil-vertical` dan `--veil-center` menjaga rasio kontras teks tetap tajam di area baca utama tanpa menutup keindahan ilustrasi & animasi langit di latar.
- **Medali Potret & Banner Rak Besok:**
  - Medali potret persona memakai `dreampsi-vignette-day.jpg` dan `dreampsi-vignette-night.jpg`.
  - Banner Rak Besok memakai `rak-besok-day.jpg` dan `rak-besok-night.jpg`.
- **Aksesibilitas Gerak:** Seluruh animasi latar dan ornamen hanya menganimasikan properti ramah GPU (`transform`, `opacity`, `stroke-dashoffset`), menyesuaikan tempo lewat `--motion-scale` (`1.0` Siang -> `1.28–1.30` Malam/Tenang), dan **100% berhenti dengan konten tetap tampil penuh pada `@media (prefers-reduced-motion: reduce)`**.

---

## 2. Color Tokens (WCAG AA >= 4.5:1 Verified)

### Night World (`[data-atmosphere="night"]` — Deep Twilight Sanctuary)
- `--canvas`: `#111720` (Deep Twilight Slate — bebas `#000000` murni)
- `--surface`: `#18202B`
- `--surface-raised`: `#202A38`
- `--ink`: `#E8EDF2` (`12.3:1 – 15.3:1` AAA)
- `--ink-secondary`: `#A4B2C6` (`6.7:1 – 8.4:1` AA+)
- `--ink-muted`: `#8D9CB2` (`5.2:1 – 6.5:1` AA PASS, termasuk teks dicoret solid di Rak Besok)
- `--accent-calm`: `#7FB3A8` (`6.2:1 – 7.6:1` AA PASS; teks di atas tombol `#111720`)
- `--accent-warm`: `#E2B887` (`7.9:1 – 9.8:1` AAA; termasuk CTA utama `CrisisCard` Mode Malam)
- `--accent-dusk`: `#B49FCC` (`6.1:1 – 7.5:1` AA PASS — khusus kuadran *Lelah & Berat*)
- `--crisis`: `#EB9490` (`6.3:1 – 7.9:1` AA PASS)
- `--crisis-bg`: `#261A1E`
- `--crisis-cta`: `#E2B887` (teks `--crisis-cta-ink`: `#111720`, rasio `9.8:1` AAA)
- `--hairline`: `rgba(228, 233, 240, 0.10)`
- `--chip-border`: `rgba(228, 233, 240, 0.18)`

### Day World (`[data-atmosphere="day"]` — Sunlit Limestone Paper)
- `--canvas`: `#F5F1E8` (Warm Limestone Paper — bebas `#FFFFFF` silau)
- `--surface`: `#ECE6DA`
- `--surface-raised`: `#FAF7F1`
- `--ink`: `#1E262A` (`12.4:1 – 14.4:1` AAA)
- `--ink-secondary`: `#4D5B62` (`5.7:1 – 6.6:1` AA)
- `--ink-muted`: `#5B686D` (`4.6:1 – 5.4:1` AA PASS)
- `--accent-calm`: `#346B5F` (`5.0:1 – 5.8:1` AA PASS; teks di atas tombol `#FAF7F1`)
- `--accent-warm`: `#8E561B` (`4.8:1 – 5.6:1` AA PASS)
- `--accent-dusk`: `#6A5584` (`5.2:1 – 6.1:1` AA PASS — khusus kuadran *Lelah & Berat*)
- `--crisis`: `#A83A35` (`5.1:1 – 5.9:1` AA PASS)
- `--crisis-bg`: `#FAF1EF`
- `--crisis-cta`: `#A83A35` (teks `--crisis-cta-ink`: `#FAF7F1`, rasio `5.15:1` AA)
- `--hairline`: `rgba(30, 38, 42, 0.11)`
- `--chip-border`: `rgba(30, 38, 42, 0.18)`

---

## 3. Typography (`next/font/google`)

- **Display, Wordmark & Sapaan (`--font-display`):** `Fraunces` (weight `400`, `500`, *tracking* `-0.02em`, `text-wrap: balance`).
- **UI & Ruang Baca (`--font-sans`):** `DM Sans` (weight `400`, `500`, `600`, obrolan `15.5px`, `line-height: 1.68–1.70`, lebar maksimal `65ch–68ch`).
- **Angka, Tanggal, Skor & PMID (`.tabular-nums`):** `font-variant-numeric: tabular-nums`.

---

## 4. Arsitektur Layar & Kontrol Kunci

1. **Header & Navigasi (`AppShell.tsx`):**
   - Jangkar kiri selalu `[DreamPsiLogo mark] DreamPsi` + sub-label persona aktif.
   - Navigasi desktop 4 tab (`Hari Ini`/`Malam Ini`, `Peta Pola`, `Pustaka`, `Pengaturan`), sakelar Atmosfer `Auto / Siang / Malam`, serta tombol **`Bantuan 119`** 1 klik.
   - Mobile `< md`: tombol pil siklus Atmosfer `>= 44x44px` berlabel jelas + tombol `119` + Bottom Nav 4 ikon berbeda stroke `1.5` (`SunArchGlyph`/`MoonCrestGlyph`, `ConstellationGlyph`, `BookOpen`, `SlidersHorizontal`).

2. **Layar Utama (`/`, `/checkin/tonight`):**
   - Desktop 3 sayap penuh (`296px | minmax(0, 1fr) | 336px`):
     - *Sayap Kiri:* `PortraitOrnateFrame` (`dreampsi-vignette-day/night.jpg`), **Pemilih 3 Persona eksklusif di Layar Utama** (**Nirmala / Lara / Baskara**), Kompas Emosi mini 4 kuadran, & daftar Sesi Jurnal.
     - *Panggung Tengah:* Stream jurnal editorial tanpa gelembung bot berat, *Whisper Prompts*, indikator mengetik beranimasi lentera + pena daun, `ComposerOrnateFrame` berclasp tengah presisi, serta tombol kirim `SendSealButton` memakai crest **DreamPsi** (`logo-seal`).
     - *Sayap Kanan:* Panel langsung **Taruh di Rak Besok** (dengan tombol hapus & centang `>= 44x44px`, teks dicoret solid `#8D9CB2` di Malam, dan catatan lembut batas 1–3 langkah) + panel **Dasar Ilmiah Sesi Ini**.
   - Mobile `< lg`: header panggung ber-pemilih 3 persona ringkas + 3 chip sheet (`Emosi`, `Rak Besok`, `Sesi`, `>= 44px`), plus *drag handle* & tombol tutup `X` `>= 44x44px` pada setiap modal/sheet.

3. **Pustaka Buku Lipat 3D (`/science`):**
   - Mempertahankan mesin lipat 3D CSS/pointer React 19 (2 halaman spread desktop, 1 halaman swipe mobile).
   - Bebas ALL-CAPS eyebrow (`Rujukan 01 dari 38`), hanya 1 chip topik aktif sekaligus, strip filter mobile dilengkapi gradien petunjuk gulir tepi kanan, serta seluruh *snake_case* tag/sumber (`bedtime_offload`, `cognitive_offloading`, `cbt_reframe`, `act_defusion`, `wind_down`, `golden_kb`, `pubmed_live`) dipetakan ke label Bahasa Indonesia ramah awam sambil tetap mengirim kunci asli ke API.

4. **Peta Pola (`/insights`) & Pengaturan (`/settings`):**
   - `/insights`: Narasi Mingguan paling atas tanpa angka streak/ungu neon, kurva Bézier 7 hari interaktif ramah keyboard, *Peta Pola Saya* kolaboratif, dan akordeon *Cermin Refleksi Mandiri* PHQ-9/GAD-7 dengan ringkasan `Terakhir diisi...` tergabung di footer kartu akordeon.
   - `/settings`: Tata letak 2 kolom bersih bergaya CALM/KIT **tanpa duplikasi pemilih persona**, tombol `Hapus` memori `>= 44x44px`, pengingat email opsional, field bersyarat `OpenAI-Compatible Endpoint`, serta ekspor (`dreampsi-ringkasan-psikolog-*.md` & `dreampsi-data-pribadi-*.json`) dan penghapusan permanen UU PDP.

---

## 5. Sistem 7 Grup Animasi Ornamen & Latar

1. **Atmosfer Langit (`AtmosphereBackdrop` + `CelestialSkyBackdrop`):** Bulan sabit mengapung lembut + bintang berkelip + konstelasi + bintang jatuh halus sesekali (Malam) / Matahari hangat + sinar berputar super pelan + awan tipis melayang lembut (Siang), kunang-kunang/debu cahaya, serta ranting dedaunan bergoyang di atas latar sanctuary lama.
2. **Portrait Frame (`PortraitOrnateFrame`):** Aura bernapas & cincin berputar lambat saat hover/thinking, riak balasan masuk, ayunan clasp.
3. **Composer Frame (`ComposerOrnateFrame`):** 4 sudut filigree menggambar garis saat fokus, kilau sapuan, denyut clasp saat mengetik.
4. **Medali Segel Kirim (`SendSealButton`):** Halo bernapas saat siap, shimmer hover, klik taktil + riak, dan cincin orbit saat mengirim.
5. **Indikator Mengetik:** Lentera berayun + pena daun menggambar jejak tinta.
6. **Divider, Turn Mark & Shimmer Sitasi:** Pembatas botani mekar & kilau sapuan sekali pada sitasi baru.
7. **Kompas Emosi, Rak Besok, Navigasi & Buku 3D:** Emblem kuadran aktif saat hover/selected, coretan tinta `scaleX(0 -> 1)` + cap `WaxSealGlyph`, indikator navigasi/mode, dan lipatan kertas 3D real-time.
