# DreamPsi — Kontrak API & Arsitektur Lokal (MVP Tahap 1)

- **Produk:** DreamPsi (AI Pendamping Refleksi Malam Berbasis Ilmu Psikologi)
- **Direktori Proyek:** `D:\DreamAiPSi`
- **Frontend (`apps/web`):** `http://localhost:3000` (Next.js + TypeScript + Tailwind CSS + PWA)
- **Backend (`apps/api`):** `http://localhost:8000` (Python 3.14 + FastAPI + SQLite lokal terenkripsi AES-256-GCM + APScheduler)
- **LLM Primary:** Google Antigravity Python SDK (`google-antigravity`) — dengan fallback/opsi **OpenAI-compatible endpoint** via pengaturan / `.env`.
- **CORS:** Backend mengizinkan `http://localhost:3000` dan `http://127.0.0.1:3000`.

> Semua response menggunakan `application/json` (UTF-8). Format timestamp menggunakan ISO-8601 dengan timezone (default `Asia/Jakarta`).

---

## 1. Tipe Data Bersama

### `VerifiedReference`
```json
{
  "id": "scullin-2018-bedtime-writing",
  "citation_key": "Scullin et al., 2018",
  "title": "The effects of bedtime writing on difficulty falling asleep: A polysomnographic study comparing to-do lists and completed activity lists",
  "authors": "Scullin, M. K., Krueger, M. L., Ballard, H. K., Pruett, N., & Bliwise, D. L.",
  "journal": "Journal of Experimental Psychology: General",
  "year": 2018,
  "pmid": "29058942",
  "doi": "10.1037/xge0000374",
  "canonical_url": "https://pubmed.ncbi.nlm.nih.gov/29058942/",
  "technique_tags": ["bedtime_offload", "cognitive_offloading", "sleep_hygiene"],
  "plain_summary_id": "Menulis daftar rencana singkat untuk besok selama 5 menit sebelum tidur terbukti secara laboratorium membantu otak melepas beban dan tertidur lebih cepat dibanding memikirkan hal yang sudah berlalu.",
  "limitations_id": "Studi laboratorium pada 57 peserta dewasa; efektivitas tetap dipengaruhi kebiasaan tidur lain.",
  "verification_source": "golden_kb"
}
```

### `CrisisCard` (Wajib Deterministik pada `risk_level === 2`)
```json
{
  "title": "Kamu nggak harus menanggung ini sendirian",
  "message": "Aku peduli sama keselamatanmu, tapi sebagai AI aku tidak bisa menggantikan bantuan profesional di situasi seberat ini. Tolong hubungi layanan dukungan resmi di bawah ini sekarang, atau orang terdekat yang kamu percaya.",
  "hotlines": [
    {
      "name": "Kemenkes Healing 119 (24 Jam, Gratis)",
      "phone": "119 ext. 8",
      "url": "https://www.healing119.id/",
      "note": "Panggilan suara 119 lalu tekan 8, atau chat WhatsApp konselor lewat healing119.id"
    },
    {
      "name": "Layanan Darurat Medis / IGD Terdekat",
      "phone": "119",
      "url": null,
      "note": "Jika merasa dalam bahaya fisik langsung, segera ke IGD rumah sakit atau Puskesmas terdekat."
    }
  ]
}
```

---

## 2. Daftar Endpoint

### A. Health & Status
- **`GET /api/health`**
  - Response `200`:
    ```json
    {
      "status": "ok",
      "app": "DreamPsi",
      "llm_mode": "antigravity",
      "llm_ready": true,
      "llm_detail": "google-antigravity SDK ready",
      "database": "sqlite_encrypted",
      "golden_kb_count": 38,
      "scheduler_running": true
    }
    ```

### B. Profil, Consent UU PDP & Preferensi Malam
- **`GET /api/profile`**
  - Response `200`:
    ```json
    {
      "display_name": "Sahabat",
      "timezone": "Asia/Jakarta",
      "bedtime_checkin_time": "22:00",
      "tone_preset": "hangat_santai",
      "persona_mode": "friend",
      "agent_name": "Lara",
      "user_address_term": "kamu",
      "push_enabled": false,
      "email_reminder_enabled": false,
      "email": null,
      "consent_accepted": false,
      "consent_version": "1.0",
      "consent_at": null,
      "llm_mode": "antigravity",
      "llm_base_url": "",
      "llm_model": "",
      "has_llm_api_key": false
    }
    ```
- **`PUT /api/profile`**
  - Body (partial update diizinkan): field dari `GET /api/profile` (plus opsional `llm_api_key` — tidak pernah dikembalikan ulang dalam plaintext di `GET`, hanya flag `has_llm_api_key: boolean`).
  - Response `200`: objek profil terbaru.

### C. Check-in Malam Proaktif & Fitur Ramah Tidur
- **`GET /api/checkin/tonight`**
  - Response `200`:
    ```json
    {
      "date": "2026-12-06",
      "scheduled_time": "22:00",
      "in_bedtime_window": true,
      "completed_today": false,
      "greeting": "Hai, gimana hari kamu tadi? Kerasa cukup ngalir atau lumayan bikin penat?",
      "consecutive_misses": 0,
      "backoff_suggested": false,
      "today_checkin": null,
      "offload_items": [
        { "id": "uuid", "text": "Kirim revisi tugas besok jam 9", "done": false, "created_at": "..." }
      ],
      "active_session_id": null
    }
    ```
- **`POST /api/checkin/quick`** (Mode Cepat 30 Detik)
  - Body:
    ```json
    {
      "mood_valence": 3,
      "arousal_level": 4,
      "sleep_readiness": 2,
      "tomorrow_offload": ["Balas email dosen jam 9 pagi"],
      "good_thing": "Tadi sore sempat minum kopi hangat dengan tenang",
      "note": "Agak capek tapi lega sudah selesai"
    }
    ```
  - Response `200`:
    ```json
    {
      "checkin": { "...": "..." },
      "closing_note": "Terima kasih sudah mampir sebentar malam ini...",
      "risk_level": 0,
      "crisis_card": null,
      "citations": [ { "...VerifiedReference..." } ]
    }
    ```
- **`POST /api/checkin/offload`** (Tambah item "Titip untuk Besok")
  - Body: `{ "text": "Siapkan slide presentasi 15 menit besok pagi" }`
  - Response `201`: `{ "id": "uuid", "text": "...", "done": false, "created_at": "...", "citation": { "...Scullin 2018..." } }`
- **`PATCH /api/checkin/offload/{item_id}`**
  - Body: `{ "done": true }` atau `{ "text": "..." }`
  - Response `200`: objek offload terbaru.
- **`DELETE /api/checkin/offload/{item_id}`**
  - Response `200`: `{ "deleted": true }`

### D. Percakapan dengan DreamPsi (Bedtime Sanctuary Chat)
- **`GET /api/sessions`**
  - Response `200`: `{ "sessions": [{ "id": "uuid", "title": "Check-in 6 Des", "started_at": "...", "ended_at": null, "risk_level_max": 0, "message_count": 4 }] }`
- **`POST /api/sessions`**
  - Body: `{ "mode": "bedtime_chat" }` (`"bedtime_chat" | "quick_reflection" | "general"`)
  - Response `201`: `{ "session": { ... }, "opening_message": { ... } }`
- **`GET /api/sessions/{session_id}/messages`**
  - Response `200`: `{ "session": { ... }, "messages": [{ "id": "uuid", "role": "assistant"|"user", "content": "...", "modality_tag": "mi_oars"|"cbt_reframe"|"act_defusion"|"wind_down"|"crisis_protocol"|null, "risk_level": 0, "crisis_card": null, "citations": [], "created_at": "..." }] }`
- **`POST /api/chat`**
  - Body:
    ```json
    {
      "session_id": "uuid-or-null",
      "message": "Malam Lara, kepalaku masih muter soal deadline besok nih...",
      "is_bedtime_mode": true,
      "persona_mode": "friend"
    }
    ```
  - Response `200`:
    ```json
    {
      "session_id": "uuid",
      "user_message_id": "uuid",
      "assistant_message": {
        "id": "uuid",
        "role": "assistant",
        "content": "...",
        "modality_tag": "bedtime_offload",
        "risk_level": 0,
        "crisis_card": null,
        "citations": [ { "...VerifiedReference..." } ],
        "sleep_guard_triggered": false,
        "suggested_actions": ["open_offload_drawer", "quick_checkin"],
        "created_at": "..."
      }
    }
    ```
- **`POST /api/sessions/{session_id}/close`**
  - Menutup sesi dan memicu **Formulation & Memory Summarizer** (ekstraksi memori episodik & pembaruan hipotesis *Peta Pola Saya*).
  - Response `200`: `{ "closed": true, "new_memories_count": 1, "formulation_updated": true }`

### E. Formulasi Kasus Kolaboratif (*Peta Pola Saya*) & Memori
- **`GET /api/formulation`**
  - Response `200`:
    ```json
    {
      "version": 1,
      "recurring_stressors": ["Tekanan deadline malam hari"],
      "thought_patterns": ["Khawatir hasil belum cukup sempurna sebelum tidur"],
      "protective_factors": ["Menulis daftar rencana besok", "Jalan santai sore"],
      "act_values": ["Tumbuh pelan-pelan tapi sehat", "Menjaga ketenangan diri"],
      "user_confirmed": false,
      "updated_at": "..."
    }
    ```
- **`PUT /api/formulation`**
  - Body: array yang sudah diedit/dikoreksi user + `user_confirmed: true`.
  - Response `200`: objek formulasi terbaru.
- **`GET /api/memories`**
  - Response `200`: `{ "memories": [{ "id": "uuid", "summary": "...", "category": "stressor"|"strength"|"preference"|"context", "user_pinned": false, "created_at": "..." }] }`
- **`DELETE /api/memories/{memory_id}`**
  - Response `200`: `{ "deleted": true }`

### F. Dashboard Pola Mingguan & Asesmen Opsional (Non-Diagnostik)
- **`GET /api/insights/weekly`**
  - Response `200`:
    ```json
    {
      "week_start": "2026-11-30",
      "week_end": "2026-12-06",
      "daily_points": [
        { "date": "2026-12-01", "mood_valence": 3, "arousal_level": 4, "sleep_readiness": 2 }
      ],
      "latest_review": {
        "pattern_summary": "...",
        "sleep_mood_insight": "...",
        "next_week_focus": "...",
        "recommend_human_care": false
      },
      "recent_assessments": []
    }
    ```
- **`POST /api/insights/weekly/generate`**
  - Memicu **Weekly Pattern Reviewer** secara langsung untuk 7 hari terakhir.
  - Response `200`: objek `latest_review`.
- **`GET /api/assessments`** & **`POST /api/assessments`**
  - `POST` Body: `{ "instrument": "PHQ9" | "GAD7", "item_scores": [1, 0, 2, ...] }`
  - Response `200`: `{ "id": "uuid", "instrument": "PHQ9", "total_score": 6, "severity_band": "ringan", "disclaimer": "Ini cermin refleksi mandiri, bukan diagnosis medis...", "item9_flagged": false, "crisis_card": null, "citation": { "...Kroenke 2001 / Spitzer 2006..." } }`
  - **Aturan Wajib:** Jika `instrument === "PHQ9"` dan item ke-9 (`item_scores[8] > 0`), wajib set `item9_flagged: true` dan sertakan `crisis_card` Kemenkes Healing 119 ext. 8!

### G. Referensi Ilmiah Terverifikasi
- **`GET /api/references`** — seluruh katalog *Golden Evidence KB* terverifikasi.
- **`GET /api/references/search?q=...`** — cari di *Golden KB* + opsi *live lookup* ke NCBI PubMed E-utilities API (hanya mengembalikan hasil terverifikasi nyata).

### H. Web Push PWA (Proaktif Malam)
- **`GET /api/push/vapid-public-key`** -> `{ "public_key": "...", "configured": true }`
- **`POST /api/push/subscribe`** -> simpan subscription (`endpoint`, `keys.p256dh`, `keys.auth`, `device_label`) terenkripsi.
- **`POST /api/push/test`** -> kirim 1 contoh notifikasi malam netral privasi (*"Hai, lagi pengin jeda sebentar atau nitip isi kepala sebelum tidur bareng Lara?"*).

### I. Privasi & Hak Subjek Data (UU PDP No. 27/2022)
- **`GET /api/privacy/export?format=json|markdown`** -> mengunduh seluruh riwayat, formulasi, tren mood, dan asesmen (format `markdown` berheader `# Ringkasan Refleksi Pribadi — DreamPsi` dengan filename `dreampsi-export-YYYY-MM-DD.md` agar siap dibawa ke konsultasi psikolog manusia).
- **`DELETE /api/privacy/purge`** -> menghapus permanen seluruh percakapan, check-in, memori, formulasi, dan asesmen lokal.
