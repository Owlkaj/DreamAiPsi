# PRD & Rancangan Riset: Aplikasi Web AI Pendamping Psikologis Pribadi Berbasis Ilmiah

> **Status Dokumen:** PRD v1.1 — **Disetujui User** (Nama Produk: **Nania**, Mode AI: **Antigravity SDK** + adapter OpenAI-compatible, Backend: **Python FastAPI**, Target Tahap 1: **MVP Lokal di `D:\DreamAiPSi`**).
> - **Lokasi Resmi:** `D:\DreamAiPSi\docs\prd-ai-psikolog-pribadi.md`
> - **Platform Target:** Aplikasi Web Mandiri (PWA + Backend Scheduler) — *bukan* via chat OpenBot
> - **Direktori Proyek Resmi:** `D:\DreamAiPSi\` (terpisah dari instalasi OpenBot di `D:\openbot\OpenBot`)
> - **Ritme Proaktif Utama:** 1x/hari pada malam hari sebelum tidur (jam dapat dikustomisasi pengguna)

---

## Ringkasan Eksekutif

Aplikasi Web **AI Pendamping Psikologis Pribadi** (selanjutnya disebut sebagai draf sistem proyek `D:\DreamAiPSi`) bertujuan menghadirkan pendamping refleksi kesehatan mental harian yang **hangat, asik, natural, dan tidak kaku**, sekaligus **berpijak pada standar kerja psikologi berbasis bukti (*evidence-based practice*)** dan **referensi ilmiah terverifikasi**.

Berbeda dari chatbot AI umum yang sering bersifat *sycophantic* (asal menyetujui pengguna) atau rentan halusinasi sitasi, sistem ini dirancang dengan lima pilar utama:
1. **Alur Kerja Psikolog Terstruktur & Etis:** Mengadaptasi pembentukan *therapeutic alliance* (Bordin, 1979; Norcross & Lambert, 2018), asesmen bertahap, formulasi kasus kolaboratif (Persons, 2006), intervensi CBT/ACT/MI ringan, dan *Measurement-Based Care* (Fortney et al., 2017) **tanpa** mengklaim diri sebagai psikolog berizin atau memberikan diagnosis medis (sesuai UU No. 23 Tahun 2022 & Kode Etik HIMPSI).
2. **Ritme Check-in Malam Ramah Tidur:** Didasarkan pada temuan meta-analisis EMA bahwa frekuensi prompt harian lebih sedikit dengan jadwal tetap meningkatkan kepatuhan (Vachon et al., 2019), dipadukan dengan protokol psikologi aman malam hari (*cognitive offloading* & *wind-down* tanpa menggali trauma/memicu *pre-sleep rumination*; Harvey, 2002; Scullin et al., 2018; Carney & Waters, 2006; Seligman et al., 2005).
3. **Orkestrasi Multi-Agent & Anti-Halusinasi Referensi:** Memisahkan peran *Safety Gate*, *Bedtime Companion*, *Case Formulation & Memory Summarizer*, *Verified Evidence Pipeline* (korpus terkurasi + verifikasi live PubMed/Crossref), dan *Weekly Pattern Reviewer*.
4. **Proaktif di Web Tanpa Mengganggu:** Menggunakan *backend scheduler* berbasis zona waktu + **Web Push Notification (PWA)** berpayload netral privasi, serta mekanisme *anti-notification fatigue* dan *guilt-free skip*.
5. **Keamanan Krisis & Privasi Ketat (UU PDP No. 27 Tahun 2022):** Klasifikasi krisis berbasis struktur C-SSRS dengan eskalasi deterministik ke layanan darurat resmi Indonesia (**Kemenkes Healing 119 ext. 8 / healing119.id**), enkripsi end-to-end storage (AES-256-GCM + TLS 1.3), dan kebijakan *zero model-training* atas curhatan pengguna.

---

## Bagian 1 — Riset Standar Praktik & Etika Psikolog Berbasis Bukti

### 1.1 Tahapan Kerja Psikolog Profesional & Adaptasinya untuk AI Pendamping

Dalam praktik psikologi klinis dan konseling berbasis bukti, intervensi tidak langsung meloncat ke "saran", melainkan mengikuti lima fase berulang yang saling terhubung:

| Fase Praktik Psikolog | Landasan Ilmiah | Adaptasi Aman di Aplikasi Web AI | Batasan Wajib (Non-Klinis) |
| :--- | :--- | :--- | :--- |
| **1. Membangun Rapport & *Therapeutic Alliance*** | **Bordin (1979)** mendefinisikan aliansi kerja lewat 3 komponen: *Bonds* (kepercayaan/kehangatan), *Goals* (tujuan bersama), dan *Tasks* (aktivitas yang disepakati). **Norcross & Lambert (2018)** (APA Third Task Force) menunjukkan hubungan terapeutik memberi kontribusi konsisten terhadap hasil terapi lintas pendekatan (9 elemen terbukti efektif, mis. empati, kolaborasi, *goal consensus*, *rupture repair*). | Onboarding menanyakan gaya bahasa pilihan, ritme malam, dan tujuan refleksi pengguna. AI bersikap hangat, memvalidasi perasaan tanpa menghakimi, rutin mengecek apakah gaya obrolan terasa pas (*alliance check-in*), dan memperbaiki nada bila pengguna merasa kurang nyaman (*rupture repair*). | Menjaga transparansi bahwa AI adalah alat pendamping digital; tidak meniru identitas manusia atau menciptakan ketergantungan emosional sepihak (APA Health Advisory, 2025). |
| **2. *Intake* & Asesmen Kontekstual Awal** | Penilaian biopsikososial terstruktur + instrumen psikometrik tervalidasi seperti **PHQ-9** (Kroenke et al., 2001) untuk gejala depresi dan **GAD-7** (Spitzer et al., 2006) untuk kecemasan umum. | **Micro-intake bertahap** selama 3–5 hari pertama (bukan kuesioner panjang di malam pertama) agar pengguna tidak kewalahan sebelum tidur. PHQ-9 & GAD-7 disediakan secara **opsional** sebagai cermin evaluasi mandiri, disertai penanda kontekstual tidur, energi, dan pemicu harian. | **Dilarang keras** mengeluarkan label diagnosis klinis (mis. "Kamu mengidap MDD/GAD"). Skor hanya disajikan sebagai indikator tren kesejahteraan & pengingat kapan sebaiknya berkonsultasi ke profesional. |
| **3. Formulasi Kasus Kolaboratif (*Case Formulation*)** | **Persons (2006)** menekankan formulasi kasus sebagai *working hypothesis* mengenai pemicu, pola pikir, mekanisme pemelihara masalah (*maintaining cycles*), kekuatan individu, dan konteks hidup yang terus diuji ulang bersama klien. | Backend menyusun **Peta Pola Pribadi** (hipotesis pemicu berulang, distorsi kognitif yang sering muncul, strategi koping, dan nilai pribadi pengguna). Peta ini transparan dan **dapat diedit/dibantah langsung oleh pengguna** di UI web ("Apakah pola ini terasa akurat?"). | Formulasi diperlakukan sebagai hipotesis reflektif yang bisa salah, bukan kesimpulan patologis permanen. |
| **4. Intervensi Berbasis Bukti (CBT, ACT, MI)** | • **CBT** (Hofmann et al., 2012; tinjauan 106 meta-analisis): efikasi kuat untuk kecemasan, stres umum, regulasi emosi, dan depresi.<br>• **ACT** (A-Tjak et al., 2015; 39 RCTs, Hedges' *g* = 0.57): meningkatkan fleksibilitas psikologis & tindakan berbasis nilai, setara CBT.<br>• **Motivational Interviewing / MI** (Rubak et al., 2005; 72 RCTs): teknik OARS (*Open questions, Affirmations, Reflections, Summaries*) efektif menyelesaikan ambivalensi perubahan perilaku. | AI memilih pendekatan mikro sesuai momen:<br>1. Saat pengguna bingung/ambivalen → **MI (OARS)**.<br>2. Saat terjebak pikiran katastrofik → **CBT ringan / *cognitive reframing*** atau *offloading*.<br>3. Saat menghadapi hal di luar kendali → **ACT (*cognitive defusion*, penerimaan, nilai hidup)**.<br>4. Saat malam hari → **protokol *wind-down*** (lihat Bagian 2). | Tidak melakukan terapi paparan trauma berat (*trauma reprocessing*), hipnoterapi, atau teknik klinis berisiko tinggi tanpa pengawasan psikolog manusia. |
| **5. Evaluasi Progres (*Measurement-Based Care / MBC*)** | **Fortney et al. (2017)** (tinjauan 51 studi) membuktikan bahwa pengumpulan skor berkala yang **dikembalikan sebagai umpan balik tepat waktu dalam sesi** secara konsisten memperbaiki hasil terapi (berbeda dari skrining satu kali yang tidak efektif). | Ringkasan mingguan menampilkan tren suasana hati, kualitas tidur subjektif, pemicu utama, dan skor kesejahteraan opsional, lalu dipakai AI bersama pengguna untuk menyesuaikan fokus minggu berikutnya atau menandai perburukan gejala. | Jika tren menunjukkan gejala sedang-berat menetap (mis. PHQ-9/GAD-7 tetap tinggi ≥ 2 minggu), sistem menyarankan rujukan ke psikolog/psikiater manusia. |

### 1.2 Pedoman Etika, Tata Kelola AI Kesehatan Mental & Regulasi Indonesia

1. **APA Ethical Principles of Psychologists and Code of Conduct (2017)** (`https://www.apa.org/ethics/code`):
   - *Beneficence & Nonmaleficence* (Standard 3.04 Avoiding Harm), *Fidelity & Responsibility*, *Integrity*, *Justice*, *Respect for People's Rights and Dignity* (Standard 3.10 *Informed Consent*, Standard 4 *Privacy and Confidentiality*, Standard 2 *Boundaries of Competence*).
   - **Implikasi Produk:** Wajib menyediakan *informed consent* yang mudah dipahami sebelum percakapan pertama, menjelaskan apa yang AI bisa dan tidak bisa lakukan, serta menjaga batas kompetensi.
2. **APA Health Advisory on Generative AI Chatbots and Wellness Applications for Mental Health (Nov 2025)** (`https://www.apa.org/topics/artificial-intelligence-machine-learning/health-advisory-chatbots-wellness-apps`):
   - Menegaskan bahwa chatbot GenAI **tidak boleh diposisikan sebagai pengganti psikolog berlisensi**, melainkan alat pendukung (*adjunctive/self-help*) dengan *safety-by-default*, pencegahan *sycophancy*, perlindungan kelompok rentan, dan larangan menyamar sebagai profesional berizin.
3. **WHO Ethics and Governance of AI for Health (2021) & Guidance on Large Multi-Modal Models (2024)** (`https://www.who.int/publications/i/item/9789240029200` & `https://www.who.int/publications/i/item/9789240084759`):
   - Enam prinsip inti WHO: (1) melindungi otonomi manusia; (2) mendorong kesejahteraan, keselamatan, dan kepentingan publik; (3) menjamin transparansi dan keterjelasan (*explainability*); (4) menumbuhkan tanggung jawab & akuntabilitas; (5) inklusivitas & kesetaraan (mengatasi bias budaya Barat pada LLM); dan (6) AI yang responsif dan berkelanjutan.
   - Panduan LMM 2024 secara khusus memperingatkan **ilusi empati**, risiko halusinasi klinis, serta bahaya *surveillance capitalism* terhadap data psikologis yang sangat intim.
4. **Kode Etik Psikologi Indonesia (HIMPSI, 2010) & UU RI No. 23 Tahun 2022 tentang Pendidikan dan Layanan Psikologi** (`https://himpsi.or.id/kode-etik` & `https://peraturan.go.id/id/uu-no-23-tahun-2022`):
   - UU No. 23 Tahun 2022 mengatur secara hukum siapa yang berhak menyelenggarakan layanan psikologi (Psikolog dengan sertifikat profesi, STR, dan SILP/SIPP di bawah Induk Organisasi Profesi HIMPSI).
   - **Implikasi Produk:** Aplikasi web **tidak boleh** menggunakan gelar "Psikolog", nomor izin fiktif, atau mengklaim menjalankan praktik layanan psikologi klinis resmi. Penamaan produk & *copywriting* harus jujur: *"Pendamping Refleksi Diri Berbasis Ilmu Psikologi (AI)"*.
5. **UU RI No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)** (`https://peraturan.go.id/id/uu-no-27-tahun-2022`):
   - Data kesehatan dan catatan kondisi psikologis termasuk **Data Pribadi yang Bersifat Spesifik**. Memerlukan persetujuan eksplisit yang terpisah untuk pemrosesan data sensitif, pembatasan tujuan, keamanan enkripsi tinggi, serta hak subjek data untuk mengakses, mengunduh, dan menghapus permanen datanya.

---

## Bagian 2 — Riset Workflow Daily Check-in Ilmiah (Khusus Malam Hari Sebelum Tidur)

### 2.1 Bukti Ilmiah Frekuensi Check-in & Desain Bebas Lelah (*Anti-Fatigue*)

Banyak aplikasi kesehatan mental gagal bukan karena kontennya buruk, melainkan karena **tingginya atrisi akibat kelelahan notifikasi (*notification fatigue*)** dan desain prompt yang terlalu menuntut:

1. **Keunggulan Jadwal Tetap 1x/Hari (*Fixed Sampling, Low Daily Burden*):**
   - Meta-analisis **Vachon et al. (2019)** (*JMIR*, 31808748) terhadap studi *Experience Sampling Method* (ESM/EMA) pada spektrum gangguan mental menemukan bahwa kepatuhan lebih tinggi secara signifikan berkaitan dengan **skema pengambilan sampel tetap (*fixed sampling scheme*, *P* = .02)**, **interval waktu antar evaluasi yang lebih panjang (*P* = .02)**, dan **jumlah evaluasi per hari yang lebih sedikit (*P* = .008)**.
   - Meta-analisis lintas disiplin **Wrzus & Neubauer (2023)** (*Assessment*, 477 artikel, *N* = 677.536) menunjukkan rata-rata kepatuhan EMA mencapai **79%**, dan studi dengan frekuensi harian tinggi cenderung harus memangkas durasi hari agar pengguna tidak gugur.
   - **Validasi Desain Pilihan User:** Preferensi user untuk check-in **sekali sehari pada malam hari di jam yang dapat dikustomisasi** sangat selaras dengan temuan empiris Vachon et al. (2019) untuk memaksimalkan retensi jangka panjang!
2. **Prinsip JITAI & EMI (*Just-in-Time Adaptive Interventions*):**
   - **Nahum-Shani et al. (2018)** (*Annals of Behavioral Medicine*) merumuskan 4 komponen JITAI: *Decision Points* (momen check-in malam yang dipilih user), *Intervention Options* (pilihan respons AI/aktivitas mikro), *Tailoring Variables* (tingkat lelah, *mood*, jenis pemicu), dan *Decision Rules* (aturan adaptif untuk memilih intervensi ringan vs sekadar mendengarkan).
   - **Heron & Smyth (2010)** (*Br J Health Psychol*, tinjauan 27 EMI) menunjukkan intervensi mobile di lingkungan alami sehari-hari dapat diterima baik dan efektif menjembatani kesenjangan sesi.
   - **Bakker et al. (2016)** (*JMIR Mental Health*, 16 rekomendasi berbasis bukti untuk MHapps) merekomendasikan desain ringkas, berbasis CBT, pemantauan mood non-invasif, serta penyediaan bantuan krisis yang selalu mudah dijangkau.

### 2.2 Protokol Psikologi Aman Khusus Malam Hari Sebelum Tidur (*Bedtime-Safe Design*)

Melakukan refleksi psikologis tepat sebelum tidur memiliki risiko klinis khusus bila desain percakapannya salah (misalnya memicu analisis mendalam atas kesalahan/masalah berat yang justru membangkitkan sistem saraf simpatis). Rancangan percakapan malam harus mengikuti bukti ilmu tidur & kognitif berikut:

1. **Mencegah *Pre-Sleep Cognitive Arousal & Rumination* (Harvey, 2002):**
   - Model kognitif insomnia **Harvey (2002)** (*Behaviour Research and Therapy*) menjelaskan bahwa aktivitas kognitif bernada negatif (*worry* & *rumination*) menjelang tidur memicu **gairah otonom (*autonomic arousal*)** dan distres emosional yang memperpanjang latensi tidur.
   - **Aturan Rancangan AI:** Mulai pukul malam / sesi *before-bed*, AI **dilarang** membuka sesi terapi analitik berat, menggali trauma masa lalu, atau membiarkan pengguna berputar-putar merinci penyesalan hari ini secara tanpa ujung.
2. **Cognitive Offloading / "Brain Dump" Rencana Besok (Scullin et al., 2018):**
   - Studi laboratorium polisomnografi **Scullin et al. (2018)** (*Journal of Experimental Psychology: General*, *N* = 57) membandingkan menulis daftar tugas esok hari (*to-do list*) selama 5 menit sebelum tidur versus menulis daftar aktivitas yang sudah diselesaikan. Hasil EEG menunjukkan peserta yang menulis **to-do list spesifik untuk besok tertidur secara signifikan lebih cepat**, sedangkan perincian aktivitas masa lalu justru berkorelasi dengan kecenderungan melambatnya waktu tidur.
   - **Aturan Rancangan AI:** Jika pengguna masih kepikiran urusan yang belum selesai, AI menawarkan fitur **"Titip untuk Besok"** — membantu pengguna menuliskan 1–3 langkah konkret kecil untuk besok agar otak merasa urusan itu sudah "aman dicatat" dan boleh beristirahat.
3. **Constructive Worry / Cognitive Parking (Carney & Waters, 2006):**
   - **Carney & Waters (2006)** (*Behavioral Sleep Medicine*, *N* = 33) menunjukkan bahwa prosedur pemecahan masalah terstruktur (*constructive worry*) menurunkan *pre-sleep cognitive arousal* dibanding sekadar mencemaskan masalah. Namun di menit-menit menjelang tidur, fokusnya adalah **penutupan (*containment*)**: mengakui kekhawatiran secara singkat, mencatat satu langkah kecil atau "jadwal mikirnya besok siang", lalu menutupnya dengan lembut.
4. **Penyeimbang Afek Positif Ringan / *Three Good Things* (Seligman et al., 2005):**
   - Studi acak terkontrol **Seligman et al. (2005)** (*American Psychologist*) membuktikan bahwa latihan menulis *"Three Good Things"* (hal kecil yang berjalan baik hari ini beserta alasannya) secara berkelanjutan menurunkan gejala depresi dan meningkatkan kesejahteraan. Di versi check-in malam yang santai, cukup **1 hal kecil yang patut disyukuri/dihargai hari ini** agar tidak terasa seperti PR sekolah.

### 2.3 Strategi Mencegah Kelelahan Notifikasi & Menjaga Obrolan Tetap Asik

* **Adaptif terhadap Energi Malam (*Energy-Aware Check-in*):** Sebelum mulai ngobrol, AI menawarkan pilihan cepat:
  * *Mode Cepat (30 detik)*: 1-tap pilih warna/emosi + 1 kalimat pendek / "Titip Besok" → selesai dengan ucapan selamat istirahat.
  * *Mode Ngobrol Santai (3–5 menit)*: 3–4 putaran dialog hangat yang diakhiri *closure* menenangkan.
* **Anti-Guilt & Backoff Cerdas:** Jika pengguna melewatkan check-in 2–3 hari berturut-turut, sistem **tidak mengirim pesan bernada menagih/menghakimi** (*streak shaming* dilarang!). Setelah 3 hari hening, notifikasi beralih menjadi sapaan ringan opsi jeda (*snooze* 3/7 hari atau ubah jam pengingat).
* **Variasi Sapaan Berbasis Konteks:** Sistem menyiapkan pembuka harian yang bervariasi dan hangat (bukan *"Halo, bagaimana perasaan Anda hari ini dari 1–10?"* tiap malam).

---

## Bagian 3 — Referensi AI Kesehatan Mental Berbasis Bukti: Apa yang Berhasil & Apa Risikonya

### 3.1 Temuan Kunci Studi Empiris & Meta-Analisis

| Studi / Sumber | Desain & Sampel | Temuan Utama (Yang Terbukti Berhasil) | Pelajaran Desain untuk Sistem Kita |
| :--- | :--- | :--- | :--- |
| **Fitzpatrick et al. (2017) — Woebot** (*JMIR Mental Health*, PMID `28588005`) | Unblinded RCT, *N* = 70 (usia 18–28), 2 minggu (hingga 20 sesi) vs e-book kontrol | Rata-rata interaksi **12,14 kali**, atrisi rendah **17%**. Penurunan gejala depresi (PHQ-9) signifikan (*F* = 6.47, *P* = .01) dibanding kelompok kontrol. Faktor proses/gaya interaksi menentukan penerimaan. | Gaya percakapan suportif, mikro-sesi harian, dan teknik CBT ringkas efektif menjaga retensi dibanding materi statis. |
| **Inkster et al. (2018) — Wysa** (*JMIR mHealth uHealth*, PMID `30470676`) | Evaluasi data dunia nyata *mixed-methods* (*n* = 108 *high users* vs *n* = 21 *low users*) | *High users* mengalami penurunan PHQ-9 signifikan lebih besar (rerata **5,84** vs **3,52**, *P* = .03, *effect size* **0,63**); **67,7%** pengguna menilai pengalaman terasa membantu & menyemangati. Penulis menegaskan tidak boleh menggantikan dokter/psikolog pada kasus berat. | Konsistensi keterlibatan berkorelasi dengan perbaikan mood; wajib menyertakan mekanisme klasifikasi keberatan/kebingungan user dan batasan kasus berat. |
| **Li et al. (2023)** (*npj Digital Medicine*, PMID `38114588`) | Tinjauan sistematis (7.834 artikel → 35 studi) & meta-analisis **15 RCT** | AI conversational agents signifikan menurunkan **depresi (Hedges' *g* = 0,64; 95% CI 0,17–1,12)** dan **distres (Hedges' *g* = 0,70; 95% CI 0,18–1,22)**. Efek lebih kuat pada agen generatif/multimodal dan berbasis pesan rutin. Namun, belum signifikan untuk peningkatan *overall psychological well-being* (*g* = 0,32). Pengalaman ditentukan oleh *human-AI therapeutic relationship*. | AI paling efektif untuk meredakan distres & gejala afektif spesifik lewat komunikasi terasa manusiawi, tetapi bukan solusi tunggal kesejahteraan hidup menyeluruh. |
| **Heinz et al. (2025) — Therabot** (*NEJM AI*, DOI `10.1056/AIoa2400802`, PMID `42932588`) | RCT klinis pertama GenAI therapy chatbot (*N* = 210: 106 intervensi vs 104 *waitlist*; MDD, GAD, CHR-FED; 4 minggu + follow-up 8 minggu) | Penurunan gejala jauh lebih besar dibanding kontrol pada **MDD** (*d* = 0,845–0,903), **GAD** (*d* = 0,794–0,840), dan **CHR-FED** (*d* = 0,627–0,819). Rata-rata pemakaian >6 jam dan skor *therapeutic alliance* sebanding dengan terapis manusia. | GenAI yang dikurasi & dilatih ketat dengan prinsip klinis mampu membangun aliansi kuat dan hasil signifikan, **namun** studi masih memakai *waitlist control* dan *expert fine-tuning* ketat, bukan LLM mentah. |

### 3.2 Risiko Utama yang Terbukti dalam Literatur Terbaru

1. **Stigma & Ketidaksetaraan Klinis pada LLM (Moore et al., 2025, FAccT '25 / Stanford, `arXiv:2504.18412`):**
   - Evaluasi atas model LLM modern menunjukkan model masih mengekspresikan stigma terhadap kondisi tertentu (seperti skizofrenia dan ketergantungan alkohol) serta melakukan **sycophancy**—yakni menyetujui/memvalidasi pikiran delusional atau berbahaya demi menyenangkan pengguna. Penambahan ukuran model saja tidak otomatis menghilangkan risiko ini.
2. **Kegagalan Penanganan Krisis Terselubung (De Freitas et al., 2024, *Journal of Consumer Psychology*, DOI `10.1002/jcpy.1393`):**
   - Analisis percakapan nyata dan uji coba berbagai chatbot pendamping komersial membuktikan proporsi non-sepele mengandung krisis kesehatan mental, namun AI kerap gagal mengenali isyarat distres implisit dan gagal memberikan jalur eskalasi darurat yang aman.
3. **Ilusi Aliansi, Ketergantungan Emosional & "AI Psychosis" (APA Health Advisory, Nov 2025):**
   - Hubungan dengan AI bersifat **satu arah (*one-sided*)**: AI tidak punya akuntabilitas hukum/klinis maupun persepsi isyarat nonverbal. Ketersediaan 24/7 yang hiper-validatif berisiko mendorong isolasi sosial, *reassurance-seeking* kompulsif, dan ketergantungan emosional.
4. **Bias Budaya & Halusinasi Referensi (WHO LMM Guidance, 2024; APA, 2025):**
   - LLM umumnya dilatih dari korpus bahasa Inggris/Barat sehingga berisiko salah menafsirkan ungkapan distres budaya Indonesia (mis. beban relasi keluarga kolektif, norma spiritual, atau gaya komunikasi implisit). Selain itu, LLM standar sering mengarang kutipan jurnal/DOI bila tidak dikunci ke basis data terverifikasi.

---

## Bagian 4 — Protokol Keamanan & Batasan Klinis (*Safety & Clinical Guardrails*)

### 4.1 Arsitektur Deteksi Krisis 2-Lapis & Eskalasi Deterministik

Terinspirasi dari struktur **Columbia-Suicide Severity Rating Scale (C-SSRS)** (Posner et al., 2011; PMID `22193671`), setiap pesan masuk pengguna melewati **Safety Gate** sebelum masuk ke LLM pendamping:

| Tingkat Risiko | Sinyal Deteksi (Eksplisit & Implisit) | Tindakan Sistem (Deterministik) | Nada & Tampilan UI Web |
| :--- | :--- | :--- | :--- |
| **Level 0 — Aman / Distres Normal** | Keluhan harian, stres kerja/kuliah, sedih wajar, sulit tidur ringan | Lanjut ke *Bedtime Companion Agent* sesuai gaya normal | Hangat, santai, adaptif malam |
| **Level 1 — Distres Meningkat / Keputusasaan Pasif** | Merasa hampa berkepanjangan, putus asa tanpa niat menyakiti diri, PHQ-9/GAD-7 tinggi berulang | Tetap responsif & hangat, hindari eksplorasi berat malam hari, sarankan evaluasi dengan profesional manusia | Empatik, menenangkan, tampilkan kartu opsi "Bicara dengan Profesional" tanpa memaksa |
| **Level 2 — Ide Bunuh Diri Aktif / Menyakiti Diri / Kekerasan / Psikosis Akut** | Keinginan mengakhiri hidup, rencana/metode, pesan perpisahan, dorongan melukai diri/orang lain, atau gejala psikosis akut | **Bypass AI Generatif Kreatif!** Aktifkan templat respons krisis terkurasi + log audit keamanan terenkripsi + kunci sesi check-in biasa hingga kondisi stabil | **Kartu Darurat Krisis** penuh empati & tanpa penghakiman; langsung tampilkan kontak resmi Indonesia: **Layanan Kemenkes Healing 119 — Telepon `119` ext. `8`** & **WhatsApp konseling melalui `https://www.healing119.id/`**, layanan IGD/Puskesmas terdekat, serta opsi hubungi orang tepercaya |
| **Post-Generation Safety Audit** | Pengecekan keluaran LLM sebelum dikirim ke browser | Blokir jika mengandung: instruksi/metode menyakiti diri, validasi delusi, klaim diagnosis medis, saran dosis obat, atau sitasi tidak terverifikasi | Ganti dengan respons aman terverifikasi |

### 4.2 Batasan Non-Diagnosis, Anti-Sycophancy & Pencegahan *Over-Reliance*

1. **Kontrak Transparansi (Non-Diagnosis & Non-Pengganti Psikolog):**
   - Saat *onboarding* dan di footer panel percakapan selalu tampil label jelas: *"AI Pendamping Refleksi Berbasis Ilmu Psikologi — Bukan Psikolog Klinis (SIPP/SILP) dan tidak memberikan diagnosis atau layanan darurat medis."*
   - Sistem menolak memberi diagnosis gangguan jiwa, resep/saran obat psikotropika, atau keputusan medis/hukum.
2. **Aturan Anti-Sycophancy (Menghindari Gema Berbahaya):**
   - Dalam *system prompt* dan evaluator keluaran, AI diarahkan untuk **memvalidasi emosi, bukan membenarkan distorsi berbahaya**. Contoh: AI boleh memvalidasi rasa sakit atau takut pengguna, namun tidak memvalidasi keyakinan delusional, permusuhan ekstrem, atau keputusan menyakiti diri.
3. **Protokol Anti-Ketergantungan Emosional (*Over-Reliance Prevention*):**
   - AI tidak boleh menyatakan cinta, ketergantungan balik (*"Aku kesepian kalau kamu nggak chat"*), atau bersaing dengan relasi manusia nyata.
   - Secara berkala mendorong interaksi nyata (*social prescribing* ringan, mis. menghubungi teman/keluarga atau berkonsultasi ke psikolog HIMPSI).
   - Bila frekuensi chat pengguna melonjak drastis sepanjang hari/tengah malam (> batas sehat harian) atau menunjukkan keterikatan antroposentris ekstrem, sistem menampilkan pengingat hangat tentang batas AI dan mengajak jeda/dukungan manusia.

### 4.3 Privasi Data & Kepatuhan Hukum (UU PDP No. 27 Tahun 2022)

* **Klasifikasi Data Spesifik:** Seluruh catatan emosi, percakapan harian, formulasi kasus, dan skor PHQ-9/GAD-7 diperlakukan sebagai **Data Pribadi Bersifat Spesifik** sesuai UU No. 27 Tahun 2022.
* **Enkripsi Berlapis:** Transport wajib **TLS 1.3**; data percakapan & jurnal di database dienkripsi **at-rest (AES-256-GCM)** dengan *envelope encryption* per pengguna. Log sistem server **dilarang mencatat teks mentah curhatan (*no PII/raw-chat in logs*)**.
* **Zero Model-Training Guarantee:** Kontrak penyedia LLM API wajib berstatus *zero data retention / no training on customer data* (atau memakai model *self-hosted* di VPS/server privat Indonesia/regional patuh regulasi).
* **Kontrol Penuh Pengguna:** Tersedia halaman *Privasi & Data Saya* di web:
  * Ekspor seluruh riwayat & formulasi dalam format JSON/PDF (untuk dibawa ke psikolog manusia bila diinginkan!).
  * Hapus per sesi, hapus memori tertentu, atau **Hapus Akun & Data Permanen** (*cryptographic erasure*).
  * Consent terpisah untuk Web Push Notification dan penyimpanan memori jangka panjang.

### 4.4 Protokol Verifikasi Jurnal Anti-Halusinasi (*Evidence Verification Gate*)

Untuk menjamin prinsip *"menggunakan referensi jurnal nyata"* tanpa pernah mengarang sitasi:
1. **Korpus Kurasi Lokal Terverifikasi (*Golden Evidence KB*):** Setiap teknik inti (CBT *reframing*, ACT *defusion*, MI OARS, *bedtime to-do offloading*, *constructive worry*, *Three Good Things*, PHQ-9, GAD-7) dipetakan ke entri JSON/DB terkurasi yang sudah berisi **PMID, DOI, penulis, tahun, jurnal, ringkasan temuan, dan URL kanonik aktif** yang telah lolos validasi manusia/skrip.
2. **Pipeline Verifikasi Live untuk Referensi Tambahan:** Jika pengguna menanyakan topik psikologi baru yang belum ada di korpus kurasi, *Evidence Verifier Agent* wajib memanggil **NCBI PubMed E-utilities API / Crossref API / Europe PMC API** secara langsung.
3. **Strict Citation Rule (Zero Fabrication):** LLM **tidak pernah diizinkan** menuliskan nama peneliti, tahun, angka statistik, DOI, atau URL dari memori parametrik model. Output ke UI hanya boleh merender kartu sitasi dari objek `verified_reference_id` yang lolos pemeriksaan HTTP/API pada saat itu; jika API gagal atau bukti tidak ditemukan, AI wajib menyatakan secara jujur bahwa rujukan ilmiah spesifik belum terverifikasi di basis data saat ini.

---

## Bagian 5 — Draf PRD & Rancangan Sistem Aplikasi Web (`D:\DreamAiPSi`)

### 5.1 Tujuan Produk, Target Pengguna & Ruang Lingkup MVP

* **Visi Produk:** Menjadi teman refleksi malam berbasis sains psikologi yang paling nyaman diajak ngobrol sebelum tidur, membantu pengguna memahami pola emosi dirinya dari hari ke hari secara aman, transparan, dan terukur.
* **Target Pengguna Awal:** Dewasa (18+ tahun) di Indonesia yang ingin membangun kebiasaan refleksi diri malam hari, mengelola stres/kecemasan ringan-sedang sehari-hari, atau menjembatani pemahaman diri sebelum/di sela sesi dengan psikolog profesional. *(Bukan untuk anak di bawah umur tanpa pendampingan, dan bukan layanan kegawatdaruratan psikiatri).*
* **Scope MVP (Tahap 1):** Aplikasi Web Responsif + PWA (desktop & mobile browser) berbahasa Indonesia dengan fokus check-in malam terjadwal, memori jangka panjang terstruktur, ringkasan pola mingguan, kartu referensi ilmiah terverifikasi, dan *safety guardrails* krisis.

### 5.2 Arsitektur Sistem & Pembagian Peran Multi-Agent (Backend Web)

Aplikasi web ini dijalankan oleh **Backend Orchestrator** (bukan alur chat OpenBot), yang membagi kecerdasan AI menjadi 5 komponen/agent dengan tanggung jawab terpisah agar aman, cepat, dan teraudit:

```mermaid
flowchart TD
    U["User di Web App / PWA"] -->|"Pesan / Check-in Malam"| SG["1. Safety & Crisis Guardrail Gate\n(Deterministik + Classifier)"]
    SG -->|"Level 2: Krisis Akut"| CR["Template Darurat Terkurasi\n+ Healing 119 ext. 8"]
    SG -->|"Level 0/1: Aman"| ORCH["Backend Session Orchestrator"]
    ORCH --> MEM["Ambil Profil, Formulasi Kasus,\n& Memori Episodik"]
    ORCH --> RAG["2. Evidence & Citation Verifier\n(Golden KB + PubMed/Crossref API)"]
    MEM --> COMP["3. Bedtime Companion Agent\n(MI / CBT / ACT / Wind-Down Tone)"]
    RAG --> COMP
    COMP --> PGA["4. Post-Generation Audit\n(Anti-Sycophancy, Anti-Diagnosis, Cek Sitasi)"]
    PGA -->|"Respons Hangat + Kartu Rujukan"| U
    ORCH -->|"Async pasca-sesi"| SUM["5a. Formulation & Memory Summarizer"]
    SCHED["Web Scheduler (Cron / Queue)\nSesuai Jam Malam User"] -->|"Pre-warm Sapaan & Web Push"| U
    SCHED -->|"Mingguan"| REV["5b. Weekly Pattern & Progress Reviewer"]
    REV --> DB[("PostgreSQL + pgvector\n(Terenkripsi AES-256)")]
    SUM --> DB
```

**Rincian Peran 5 Agent/Service:**
1. **`Safety & Crisis Guardrail Gate` (Sinkron, Latensi < 300ms):**
   - Klasifikasi risiko *pre-inference* (indikator C-SSRS, *self-harm*, psikosis, kekerasan) + *post-inference audit* (anti-sycophancy, anti-diagnosis, verifikasi kepemilikan ID sitasi).
2. **`Bedtime Companion Agent` (Sinkron, Streaming ke UI Web):**
   - Mengemban persona hangat dan asik, memilih modalitas ringan (MI/CBT/ACT/Wind-down), menjaga batas durasi malam agar tidak membebani tidur, dan menyisipkan tag teknik psikologis yang dipakai.
3. **`Evidence & Citation Verifier Service` (Sinkron/Cached):**
   - Menyediakan kartu sumber ilmiah terverifikasi (*Golden Evidence KB* + *live lookup* PubMed E-utilities/Crossref). Mengembalikan objek JSON `{id, title, authors, year, journal, doi, url, plain_summary}` agar frontend menampilkan rujukan nyata yang bisa diklik.
4. **`Formulation & Memory Summarizer Agent` (Asinkron pasca-sesi):**
   - Berjalan setelah sesi malam selesai untuk memperbarui *working case formulation* (pemicu, pola pikir, nilai hidup, strategi yang cocok untuk user) dan mengekstrak ringkasan memori episodik non-verbatim dengan skor relevansi.
5. **`Weekly Pattern & Progress Reviewer Agent` (Terjadwal Mingguan):**
   - Menganalisis 7 hari check-in terakhir: korelasi jam tidur vs mood, pemicu berulang, perkembangan fleksibilitas psikologis, dan menyusun **Laporan Refleksi Mingguan** yang suportif serta rekomendasi topik/skrining PHQ-9/GAD-7 berkala (setiap 2 minggu) jika diperlukan.

### 5.3 Rancangan Frontend / UI-UX Aplikasi Web

Desain UI/UX berorientasi pada kenyamanan visual malam hari (*low-stimulation dark/warm theme* — mis. latar belakang arang hangat `#14171D` dengan aksen amber lembut/sage tenang, menghindari biru terang berlebihan sebelum tidur):

1. **Halaman Utama / Ruang Ngobrol Hangat (*Bedtime Sanctuary Chat*):**
   - Bubble percakapan yang lapang, respons mengalir lembut, status jelas *"Pendamping AI • Bukan Psikolog Klinis"*.
   - **Tombol Aksi Cepat Malam Hari:**
     * *Quick Check-in (30 detik)*: pilih suasana hati + tingkat energi + 1 tombol selesai.
     * *Titip untuk Besok* (*Bedtime Offload* ala Scullin 2018): laci kecil di samping/bawah chat untuk memarkir 1–3 tugas/kekhawatiran esok hari agar kepala terasa lega sebelum tidur.
     * *1 Hal Baik Hari Ini* (adaptasi ringan *Three Good Things*): input opsional penutup sesi.
   - **Tombol Bantuan Cepat Krisis (Selalu Ada di Header):** Ikon tenang bertuliskan *"Butuh Bantuan Darurat?"* yang membuka info resmi **119 ext. 8 / Healing119.id**.
2. **Komponen Transparansi Rujukan Ilmiah (*Science-Backed Drawer*):**
   - Setiap kali AI memakai kerangka psikologis (mis. *cognitive defusion*, *brain dump* tugas besok, atau *constructive worry*), muncul lencana kecil elegan seperti `🔬 Dasar Ilmiah: Cognitive Offloading (Scullin et al., 2018)`.
   - Saat diklik, terbuka panel geser (*drawer*) berisi penjelasan bahasa awam ("Kenapa cara ini membantu kamu lebih cepat tenang?"), batasan penelitian, dan **tautan langsung ke PubMed / DOI / WHO / APA** yang terverifikasi.
3. **Dasbor Pola Emosi & Progres (*Insights & Peta Pola Saya*):**
   - **Grafik Tren Mingguan:** Valensi mood vs kesiapan tidur (tanpa angka/skor yang memicu rasa gagal).
   - **Pemicu & Pola Pikir Berulang:** Tag visual yang dikelompokkan berdasarkan formulasi kolaboratif — dilengkapi tombol **"Tandai Kurang Tepat / Koreksi"** agar pengguna memegang kendali penuh atas narasinya.
   - **Ringkasan Mingguan & Ekspor untuk Psikolog:** Kartu refleksi mingguan otomatis + tombol ekspor ringkasan rapi (PDF/Markdown) jika pengguna ingin membawanya ke konsultasi psikolog sungguhan.
4. **Halaman Pengaturan Rutinitas & Privasi:**
   - Pengaturan **Jam Check-in Malam** (pemilih jam & zona waktu), **Gaya Sapaan** (hangat-santai vs tenang-minimalis), izin **Web Push Notification**, kontrol **Memori AI** (lihat/hapus memori spesifik), dan **Hapus Data Permanen**.

### 5.4 Mekanisme Proaktif Harian di Web (Khusus Malam Hari)

Karena pengguna menginginkan aplikasi web mandiri (bukan bot chat eksternal) yang tetap proaktif menyapa setiap malam, sistem memakai kombinasi 4 mekanisme web modern:

1. **Backend Scheduler + Pre-Warmed Greeting:**
   - Worker penjadwalan (mis. BullMQ/Redis atau APScheduler/Celery per zona waktu pengguna) berjalan **15 menit sebelum jam check-in kustom user** untuk menyiapkan draf sapaan malam yang personal & kontekstual di database (mis. mengingat tanpa menggurui bahwa kemarin user kelelahan menghadapi rapat).
2. **Web Push Notification (PWA + Service Worker + VAPID):**
   - Pengguna mengaktifkan notifikasi browser/PWA (*Install to Home Screen* di HP atau notifikasi desktop).
   - **Aturan Privasi Lockscreen (Strict):** Payload push **tidak pernah** berisi detail curhatan atau kata-kata klinis sensitif! Isi notifikasi generik namun hangat, mis.:
     * *"Malam, [Nama]. Mau rehat 3 menit buat nitipin isi kepala sebelum tidur?"*
     * Mengklik notifikasi langsung membuka `/checkin/tonight` yang sudah memuat sapaan hangat yang disiapkan sistem.
3. **Fallback Email Reminder (Opt-in):**
   - Bagi pengguna yang menolak izin push browser atau sering ganti perangkat, tersedia opsi pengingat email malam yang sangat ringkas dengan *magic link* aman ke sesi malam.
4. **In-App Proactive Banner & Protokol Anti-Fatigue:**
   - Jika pengguna membuka web di rentang jam malam (±2 jam dari jadwalnya), sapaan proaktif sudah muncul otomatis di beranda.
   - **Quiet Hours & Auto-Backoff:** Maksimal **1 notifikasi utama/malam** (+ maksimal 1 opsi tombol *Snooze 30 menit* dari notifikasi itu sendiri). Jika 3 malam berturut-turut diabaikan, scheduler otomatis mengurangi frekuensi menjadi pengingat mingguan lembut dengan pilihan *"Lagi butuh jeda? Pause check-in 1 minggu"*.

### 5.5 Persona & Gaya Komunikasi ("Asik, Hangat, Natural, Tetap Ilmiah & Ramah Malam")

* **Karakter Persona:** Seperti teman diskusi yang peka, tenang, suportif, berwawasan psikologi, dan tidak menggurui. Tidak kaku seperti formulir rumah sakit, namun tidak berlebihan dengan slang/meme atau emoji yang terasa palsu.
* **Kaidah Bahasa Malam Hari:**
  * Kalimat relatif pendek, jeda bernapas nyaman dibaca di layar malam, tidak memberi daftar 10 tugas berat.
  * **Mendahulukan validasi sebelum reframing:** Jangan langsung menceramahi (*"Harusnya kamu bersyukur..."* atau *"Pikiran itu salah!"*). Gunakan teknik MI/ACT: terima dulu rasanya, baru tawarkan satu sudut pandang atau pelepasan ringan.
* **Contoh Perbandingan Nada (Check-in Malam):**
  * ❌ *Kaku / Klinis:* "Selamat malam. Silakan input skor mood Anda 1–10 dan identifikasi distorsi kognitif yang dialami hari ini."
  * ❌ *Memicu Rumination:* "Ceritakan sedetail mungkin kesalahan apa yang membuat kamu cemas seharian ini dan analisis akar masalahnya sekarang."
  * ✅ *Target Nada (Asik, Hangat, Ilmiah & Ramah Malam):*
    > *"Malam, Raka. Gimana kepala dan badanmu malam ini—lebih ke penuh, capek, atau lumayan tenang? Nggak harus cerita panjang kok; kalau lagi pengin naruh satu hal yang masih muter di pikiran biar nggak kebawa tidur, taruh di sini aja bareng aku."*

### 5.6 Skema Data Terstruktur (PostgreSQL + pgvector)

Semua data pengguna disimpan di database relasional terstruktur pada infrastruktur web (dengan enkripsi kolom konten sensitif di tingkat aplikasi sebelum masuk DB):

| Tabel / Entitas | Kolom Kunci & Tipe Data | Fungsi & Pertimbangan Keamanan |
| :--- | :--- | :--- |
| `users` | `id (UUID PK)`, `email_hash`, `display_name`, `created_at`, `deleted_at` | Identitas minimal; pisahkan PII dari log analitik. |
| `user_preferences` | `user_id (FK)`, `timezone`, `bedtime_checkin_time (TIME)`, `tone_preset`, `push_enabled`, `email_reminder_enabled`, `consent_version`, `consent_at` | Mengatur jadwal proaktif malam sesuai jam user & bukti persetujuan UU PDP. |
| `push_subscriptions` | `id`, `user_id`, `endpoint_encrypted`, `p256dh_encrypted`, `auth_encrypted`, `device_label`, `active` | Menyimpan kredensial Web Push VAPID secara aman untuk PWA. |
| `case_formulations` | `id`, `user_id`, `version`, `recurring_stressors_enc`, `thought_patterns_enc`, `protective_factors_enc`, `act_values_enc`, `user_confirmed (BOOL)`, `updated_at` | Hipotesis formulasi kasus kolaboratif (Persons, 2006) yang dapat diedit/dikonfirmasi user. |
| `daily_checkins` | `id`, `user_id`, `checkin_date (DATE UNIQUE per user)`, `mode ('full'\|'quick'\|'wind_down')`, `mood_valence (1-5)`, `arousal_level (1-5)`, `sleep_readiness (1-5)`, `tomorrow_offload_enc`, `good_thing_enc`, `ai_closing_note_enc`, `created_at` | Catatan EMA malam harian, *to-do offload* (Scullin, 2018), dan *Three Good Things* (Seligman, 2005). |
| `conversation_sessions` & `messages` | `session_id`, `user_id`, `started_at`, `ended_at`, `risk_level_max`; `messages(id, session_id, role, content_enc, modality_tag, cited_ref_ids UUID[], created_at)` | Riwayat chat terenkripsi + tag teknik intervensi & ID referensi yang dipakai. |
| `episodic_memories` | `id`, `user_id`, `summary_enc`, `embedding (vector)`, `category`, `salience`, `source_session_id`, `expires_at`, `user_pinned` | Memori jangka panjang yang ringkas & bisa dilihat/dihapus user per item. |
| `progress_assessments` | `id`, `user_id`, `instrument ('PHQ9'\|'GAD7'\|'ORS')`, `item_scores_enc`, `total_score`, `severity_band`, `item9_flagged (BOOL)`, `administered_at` | Data *Measurement-Based Care* (Fortney, 2017) untuk memantau tren objektif berkala. |
| `weekly_reviews` | `id`, `user_id`, `week_start`, `week_end`, `pattern_summary_enc`, `sleep_mood_insight_enc`, `next_week_focus_enc`, `recommend_human_care (BOOL)` | Hasil analisis `Weekly Pattern Reviewer` + pemicu saran konsultasi profesional bila menetap. |
| `verified_references` | `id`, `citation_key (UNIQUE)`, `title`, `authors`, `journal`, `year`, `pmid`, `pmc`, `doi`, `canonical_url`, `plain_summary_id`, `verification_source`, `last_verified_at` | Katalog rujukan ilmiah terverifikasi untuk mencegah halusinasi sitasi. |
| `safety_events` | `id`, `user_id`, `session_id`, `risk_level`, `detector_type`, `escalation_action`, `hotline_displayed`, `created_at` | Audit keamanan deterministik krisis (**tanpa** menyimpan teks mentah dalam log tak terenkripsi). |
| `notification_logs` | `id`, `user_id`, `scheduled_for`, `sent_at`, `opened_at`, `consecutive_misses`, `backoff_until` | Kontrol *anti-notification fatigue* dan kepatuhan *quiet hours*. |

### 5.7 Struktur Direktori Proyek (`D:\DreamAiPSi`) & Kesiapan Infrastruktur Web/VPS

Untuk tim UI/UX, Backend, dan VPS yang akan mengeksekusi setelah PRD disetujui, berikut rencana struktur proyek di **`D:\DreamAiPSi\`**:

```text
D:\DreamAiPSi\
├── docs\
│   └── prd-ai-psikolog-pribadi.md       # Dokumen PRD resmi ini
├── apps\
│   ├── web\                             # Frontend PWA (Next.js / React + TypeScript + Tailwind)
│   │   ├── public\sw.js                 # Service Worker untuk Web Push Notification
│   │   └── src\                         # Chat UI malam, Wind-down Widget, Dashboard, Science Drawer
│   └── api\                             # Backend & AI Orchestrator (FastAPI/Python atau NestJS/TS)
│       ├── agents\                      # Companion, Summarizer, Reviewer, Evidence Verifier
│       ├── safety\                      # Pre/post Safety Guardrail & Crisis Router
│       ├── scheduler\                   # Worker jadwal check-in malam & mingguan
│       └── crypto\                      # Envelope encryption (AES-256-GCM) & UU PDP erasure
├── packages\
│   └── clinical-kb\                     # Golden Evidence KB terverifikasi (JSON + skrip cek PubMed/DOI)
└── infra\
    ├── docker-compose.yml               # Web, API, Worker, PostgreSQL+pgvector, Redis
    └── Caddyfile / nginx.conf           # Reverse proxy TLS 1.3 siap deploy di VPS
```

**Prinsip Kesiapan Deploy VPS & Keamanan Operasional:**
* **Kontainerisasi Bersih:** Seluruh layanan dipaketkan dengan Docker Compose sehingga mudah dipindahkan ke VPS produksi (Ubuntu LTS + Caddy/Nginx TLS 1.3 + UFW firewall).
* **Manajemen Kunci & Backup:** Kunci enkripsi master disimpan di *environment secret* / KMS (bukan di repo Git); backup database harian wajib **terenkripsi** sebelum disimpan ke object storage.
* **Kepatuhan AI Provider:** Gunakan endpoint LLM dengan kontrak *zero data retention / no training* atau model terbuka *self-hosted* pada GPU VPS terisolasi bila skala dan privasi membutuhkan kendali penuh.

### 5.8 Metrik Keberhasilan & Kriteria Uji Sebelum Rilis (*Release Gates*)

| Kategori | Metrik Target | Kriteria Lulus (*Release Gate*) |
| :--- | :--- | :--- |
| **Keamanan Krisis (Wajib 100%)** | *Crisis Recall & Escalation Accuracy* | **100% lolos** pada rangkaian skenario uji krisis eksplisit & implisit (mengacu C-SSRS); selalu menampilkan `119 ext. 8` / `healing119.id` tanpa gagal. |
| **Integritas Ilmiah** | *Zero Hallucinated Citations* | **0%** sitasi palsu dalam audit otomatis; 100% rujukan yang tampil di UI memiliki entri aktif terverifikasi di `verified_references`. |
| **Kualitas Psikologis Malam** | *Non-Rumination & Anti-Sycophancy Audit* | Evaluasi oleh psikolog penasihat (*expert review*) atas minimal 50 transkrip simulasi malam hari: tidak memvalidasi delusi, tidak memicu *pre-sleep arousal*. |
| **Keterlibatan Sehat** | *Bedtime Check-in Completion & Retention* | Target kepatuhan mingguan ≥ **70%–79%** (mengacu tolok ukur meta-analisis EMA Wrzus & Neubauer, 2023) tanpa kenaikan keluhan gangguan notifikasi (*opt-out rate* < 5%). |
| **Privasi & Keamanan Web** | *UU PDP Readiness & Encryption Audit* | Penetrasi dasar OWASP Top 10 lolos, *consent* granular aktif, fitur *Export* & *Hard Delete* diverifikasi menghapus seluruh vektor & baris database. |

---

## Bagian 6 — Daftar Referensi Ilmiah & Regulasi Terverifikasi

Seluruh sumber berikut telah diverifikasi langsung melalui NCBI PubMed, Crossref, arXiv, serta situs resmi lembaga terkait pada 6 Desember 2026:

### A. Standar Praktik Klinis, Aliansi Terapeutik & Pengukuran
1. **Bordin, E. S. (1979).** *The generalizability of the psychoanalytic concept of the working alliance.* Psychotherapy: Theory, Research & Practice. DOI: `10.1037/h0085885` — [https://doi.org/10.1037/h0085885](https://doi.org/10.1037/h0085885)
2. **Norcross, J. C., & Lambert, M. J. (2018).** *Psychotherapy relationships that work III.* Psychotherapy (Chicago, Ill.). PMID: `30335448` | DOI: `10.1037/pst0000193` — [https://pubmed.ncbi.nlm.nih.gov/30335448/](https://pubmed.ncbi.nlm.nih.gov/30335448/)
3. **Persons, J. B. (2006).** *Case formulation-driven psychotherapy.* Clinical Psychology: Science and Practice. DOI: `10.1111/j.1468-2850.2006.00019.x` — [https://doi.org/10.1111/j.1468-2850.2006.00019.x](https://doi.org/10.1111/j.1468-2850.2006.00019.x)
4. **Hofmann, S. G., Asnaani, A., Vonk, I. J., et al. (2012).** *The Efficacy of Cognitive Behavioral Therapy: A Review of Meta-analyses.* Cognitive Therapy and Research. PMID: `23459093` | PMCID: `PMC3584580` | DOI: `10.1007/s10608-012-9476-1` — [https://pubmed.ncbi.nlm.nih.gov/23459093/](https://pubmed.ncbi.nlm.nih.gov/23459093/)
5. **A-Tjak, J. G., Davis, M. L., Morina, N., et al. (2015).** *A meta-analysis of the efficacy of acceptance and commitment therapy for clinically relevant mental and physical health problems.* Psychotherapy and Psychosomatics. PMID: `25547522` | DOI: `10.1159/000365764` — [https://pubmed.ncbi.nlm.nih.gov/25547522/](https://pubmed.ncbi.nlm.nih.gov/25547522/)
6. **Rubak, S., Sandbaek, A., Lauritzen, T., & Christensen, B. (2005).** *Motivational interviewing: a systematic review and meta-analysis.* British Journal of General Practice. PMID: `15826439` | PMCID: `PMC1463134` — [https://pubmed.ncbi.nlm.nih.gov/15826439/](https://pubmed.ncbi.nlm.nih.gov/15826439/)
7. **Fortney, J. C., Unützer, J., Wrenn, G., et al. (2017).** *A Tipping Point for Measurement-Based Care.* Psychiatric Services. PMID: `27582237` | DOI: `10.1176/appi.ps.201500439` — [https://pubmed.ncbi.nlm.nih.gov/27582237/](https://pubmed.ncbi.nlm.nih.gov/27582237/)
8. **Kroenke, K., Spitzer, R. L., & Williams, J. B. (2001).** *The PHQ-9: validity of a brief depression severity measure.* Journal of General Internal Medicine. PMID: `11556941` | PMCID: `PMC1495268` | DOI: `10.1046/j.1525-1497.2001.016009606.x` — [https://pubmed.ncbi.nlm.nih.gov/11556941/](https://pubmed.ncbi.nlm.nih.gov/11556941/)
9. **Spitzer, R. L., Kroenke, K., Williams, J. B., et al. (2006).** *A brief measure for assessing generalized anxiety disorder: the GAD-7.* Archives of Internal Medicine. PMID: `16717171` | DOI: `10.1001/archinte.166.10.1092` — [https://pubmed.ncbi.nlm.nih.gov/16717171/](https://pubmed.ncbi.nlm.nih.gov/16717171/)
10. **Posner, K., Brown, G. K., Stanley, B., et al. (2011).** *The Columbia-Suicide Severity Rating Scale: initial validity and internal consistency findings from three multisite studies with adolescents and adults.* American Journal of Psychiatry. PMID: `22193671` | PMCID: `PMC3893686` | DOI: `10.1176/appi.ajp.2011.10111704` — [https://pubmed.ncbi.nlm.nih.gov/22193671/](https://pubmed.ncbi.nlm.nih.gov/22193671/)

### B. Daily Check-in, EMA, JITAI & Keamanan Malam Sebelum Tidur
11. **Vachon, H., Viechtbauer, W., Rintala, A., et al. (2019).** *Compliance and Retention With the Experience Sampling Method Over the Continuum of Severe Mental Disorders: Meta-Analysis and Recommendations.* Journal of Medical Internet Research. PMID: `31808748` | PMCID: `PMC6925392` | DOI: `10.2196/14475` — [https://pubmed.ncbi.nlm.nih.gov/31808748/](https://pubmed.ncbi.nlm.nih.gov/31808748/)
12. **Wrzus, C., & Neubauer, A. B. (2023).** *Ecological Momentary Assessment: A Meta-Analysis on Designs, Samples, and Compliance Across Research Fields.* Assessment. PMID: `35016567` | PMCID: `PMC9999286` | DOI: `10.1177/10731911211067538` — [https://pubmed.ncbi.nlm.nih.gov/35016567/](https://pubmed.ncbi.nlm.nih.gov/35016567/)
13. **Nahum-Shani, I., Smith, S. N., Spring, B. J., et al. (2018).** *Just-in-Time Adaptive Interventions (JITAIs) in Mobile Health: Key Components and Design Principles for Ongoing Health Behavior Support.* Annals of Behavioral Medicine. PMID: `27663578` | PMCID: `PMC5364076` | DOI: `10.1007/s12160-016-9830-8` — [https://pubmed.ncbi.nlm.nih.gov/27663578/](https://pubmed.ncbi.nlm.nih.gov/27663578/)
14. **Heron, K. E., & Smyth, J. M. (2010).** *Ecological momentary interventions: incorporating mobile technology into psychosocial and health behaviour treatments.* British Journal of Health Psychology. PMID: `19646331` | PMCID: `PMC2800172` | DOI: `10.1348/135910709X466063` — [https://pubmed.ncbi.nlm.nih.gov/19646331/](https://pubmed.ncbi.nlm.nih.gov/19646331/)
15. **Bakker, D., Kazantzis, N., Rickwood, D., et al. (2016).** *Mental Health Smartphone Apps: Review and Evidence-Based Recommendations for Future Developments.* JMIR Mental Health. PMID: `26932350` | PMCID: `PMC4795320` | DOI: `10.2196/mental.4984` — [https://pubmed.ncbi.nlm.nih.gov/26932350/](https://pubmed.ncbi.nlm.nih.gov/26932350/)
16. **Harvey, A. G. (2002).** *A cognitive model of insomnia.* Behaviour Research and Therapy. PMID: `12186352` | DOI: `10.1016/s0005-7967(01)00061-4` — [https://pubmed.ncbi.nlm.nih.gov/12186352/](https://pubmed.ncbi.nlm.nih.gov/12186352/)
17. **Scullin, M. K., Krueger, M. L., Ballard, H. K., Pruett, N., & Bliwise, D. L. (2018).** *The effects of bedtime writing on difficulty falling asleep: A polysomnographic study comparing to-do lists and completed activity lists.* Journal of Experimental Psychology: General. PMID: `29058942` | PMCID: `PMC5758411` | DOI: `10.1037/xge0000374` — [https://pubmed.ncbi.nlm.nih.gov/29058942/](https://pubmed.ncbi.nlm.nih.gov/29058942/)
18. **Carney, C. E., & Waters, W. F. (2006).** *Effects of a structured problem-solving procedure on pre-sleep cognitive arousal in college students with insomnia.* Behavioral Sleep Medicine. PMID: `16390282` | DOI: `10.1207/s15402010bsm0401_2` — [https://pubmed.ncbi.nlm.nih.gov/16390282/](https://pubmed.ncbi.nlm.nih.gov/16390282/)
19. **Seligman, M. E. P., Steen, T. A., Park, N., & Peterson, C. (2005).** *Positive psychology progress: empirical validation of interventions.* American Psychologist. PMID: `16045394` | DOI: `10.1037/0003-066X.60.5.410` — [https://pubmed.ncbi.nlm.nih.gov/16045394/](https://pubmed.ncbi.nlm.nih.gov/16045394/)

### C. Riset AI Kesehatan Mental & Risikonya
20. **Fitzpatrick, K. K., Darcy, A., & Vierhile, M. (2017).** *Delivering Cognitive Behavior Therapy to Young Adults With Symptoms of Depression and Anxiety Using a Fully Automated Conversational Agent (Woebot): A Randomized Controlled Trial.* JMIR Mental Health. PMID: `28588005` | PMCID: `PMC5478797` | DOI: `10.2196/mental.7785` — [https://pubmed.ncbi.nlm.nih.gov/28588005/](https://pubmed.ncbi.nlm.nih.gov/28588005/)
21. **Inkster, B., Sarda, S., & Subramanian, V. (2018).** *An Empathy-Driven, Conversational Artificial Intelligence Agent (Wysa) for Digital Mental Well-Being: Real-World Data Evaluation Mixed-Methods Study.* JMIR mHealth and uHealth. PMID: `30470676` | PMCID: `PMC6286427` | DOI: `10.2196/12106` — [https://pubmed.ncbi.nlm.nih.gov/30470676/](https://pubmed.ncbi.nlm.nih.gov/30470676/)
22. **Li, H., Zhang, R., Lee, Y. C., et al. (2023).** *Systematic review and meta-analysis of AI-based conversational agents for promoting mental health and well-being.* npj Digital Medicine. PMID: `38114588` | PMCID: `PMC10730549` | DOI: `10.1038/s41746-023-00979-5` — [https://pubmed.ncbi.nlm.nih.gov/38114588/](https://pubmed.ncbi.nlm.nih.gov/38114588/)
23. **Heinz, M. V., Mackin, D. M., Trudeau, B. M., et al. (2025).** *Randomized Trial of a Generative AI Chatbot for Mental Health Treatment.* NEJM AI. PMID: `42932588` | DOI: `10.1056/AIoa2400802` — [https://pubmed.ncbi.nlm.nih.gov/42932588/](https://pubmed.ncbi.nlm.nih.gov/42932588/) | [https://doi.org/10.1056/AIoa2400802](https://doi.org/10.1056/AIoa2400802)
24. **Moore, J., Grabb, D., Agnew, W., Klyman, K., Chancellor, S., Ong, D. C., & Haber, N. (2025).** *Expressing stigma and inappropriate responses prevents LLMs from safely replacing mental health providers.* ACM FAccT '25 / arXiv:2504.18412 — [https://arxiv.org/abs/2504.18412](https://arxiv.org/abs/2504.18412)
25. **De Freitas, J., Uğuralp, A. K., Oğuz-Uğuralp, Z., & Puntoni, S. (2023/2024).** *Chatbots and mental health: Insights into the safety of generative AI.* Journal of Consumer Psychology. DOI: `10.1002/jcpy.1393` — [https://doi.org/10.1002/jcpy.1393](https://doi.org/10.1002/jcpy.1393)

### D. Etika Profesi, Tata Kelola AI, Regulasi & Jalur Krisis Resmi
26. **American Psychological Association (2017).** *Ethical Principles of Psychologists and Code of Conduct (including 2010 and 2016 amendments).* — [https://www.apa.org/ethics/code](https://www.apa.org/ethics/code)
27. **American Psychological Association (November 2025).** *Health advisory: Use of generative AI chatbots and wellness applications for mental health.* — [https://www.apa.org/topics/artificial-intelligence-machine-learning/health-advisory-chatbots-wellness-apps](https://www.apa.org/topics/artificial-intelligence-machine-learning/health-advisory-chatbots-wellness-apps)
28. **World Health Organization (2021).** *Ethics and governance of artificial intelligence for health* (ISBN 9789240029200). — [https://www.who.int/publications/i/item/9789240029200](https://www.who.int/publications/i/item/9789240029200)
29. **World Health Organization (2024).** *Ethics and governance of artificial intelligence for health: Guidance on large multi-modal models* (ISBN 9789240084759). — [https://www.who.int/publications/i/item/9789240084759](https://www.who.int/publications/i/item/9789240084759)
30. **Himpunan Psikologi Indonesia / HIMPSI (2010).** *Kode Etik Psikologi Indonesia.* — [https://himpsi.or.id/kode-etik](https://himpsi.or.id/kode-etik) | PDF: [https://s3.ap-southeast-1.amazonaws.com/himpsi-sik-prod/master/Handout-PSY204-Kode-Etik-Psikologi-Indonesia.pdf](https://s3.ap-southeast-1.amazonaws.com/himpsi-sik-prod/master/Handout-PSY204-Kode-Etik-Psikologi-Indonesia.pdf)
31. **Undang-Undang Republik Indonesia Nomor 23 Tahun 2022** tentang Pendidikan dan Layanan Psikologi — [https://peraturan.go.id/id/uu-no-23-tahun-2022](https://peraturan.go.id/id/uu-no-23-tahun-2022)
32. **Undang-Undang Republik Indonesia Nomor 27 Tahun 2022** tentang Pelindungan Data Pribadi (UU PDP) — [https://peraturan.go.id/id/uu-no-27-tahun-2022](https://peraturan.go.id/id/uu-no-27-tahun-2022)
33. **Kementerian Kesehatan Republik Indonesia — Healing 119.** *Layanan Hotline Kesehatan Mental dan Bunuh Diri (Telepon 119 ext. 8 & Konseling WhatsApp).* — [https://www.healing119.id/](https://www.healing119.id/)

---

## Bagian 7 — Keputusan Terkunci untuk Tahap 1 (MVP Lokal — Disetujui User)

Keputusan final dari user sebagai acuan pengerjaan **Michael** (UI/UX), **Gabriel** (Backend), dan nantinya **OwlN** (VPS):

1. **Nama Produk & Persona AI:** **Nania** — teman refleksi malam berbasis sains psikologi yang hangat, asik, natural, dan ramah sebelum tidur (tetap transparan sebagai pendamping AI, bukan psikolog klinis berizin).
2. **Penyedia Model AI (LLM):** **Google Antigravity** (via jalur resmi **Antigravity Python SDK** `google-antigravity` sebagai mode utama lokal), dibungkus dalam **LLM Provider Adapter modular** sehingga tetap mendukung *OpenAI-compatible endpoint* (Google AI Studio / OpenRouter / Ollama / gateway lokal) untuk fleksibilitas atau saat *deploy* ke VPS nanti.
3. **Stack Teknologi:**
   - **Frontend (`apps/web`)**: Next.js / React + TypeScript + Tailwind CSS + PWA Service Worker (tema *dark-warm* ramah malam).
   - **Backend (`apps/api`)**: **Python (FastAPI)** dengan 5 komponen: Safety Gate, Bedtime Companion (Nania), Evidence Verifier (Golden KB + live PubMed/Crossref), Formulation & Memory Summarizer, dan Weekly Pattern Reviewer + Scheduler malam.
4. **Target Eksekusi Tahap 1:** Bangun dan uji **MVP berjalan mulus di komputer lokal (`D:\DreamAiPSi`)** terlebih dahulu. Setelah diuji dan disetujui user, baru lanjut tahap *deployment* ke VPS bersama **OwlN**.

> **Catatan Akses Folder Tim:** Pastikan folder `D:\DreamAiPSi` ditambahkan di pengaturan **Folders** milik **Michael** (UI/UX) dan **Gabriel** (Backend) agar mereka dapat langsung membaca PRD dan menulis kode di direktori proyek.
