import type { CrisisCard, PersonaMode } from "@/types/dreampsi";

export interface PersonaProfile {
  mode: PersonaMode;
  name: string;
  role: string;
  addressTerm: string;
  description: string;
  portraitSubtitle: string;
  greetingDay: string;
  greetingNight: string;
  composerPlaceholderNew: string;
}

export const DEFAULT_PERSONA_MODE: PersonaMode = "friend";

export const PERSONA_MODE_ORDER: PersonaMode[] = [
  "partner",
  "friend",
  "elder",
];

export const PERSONA_PROFILES: Record<PersonaMode, PersonaProfile> = {
  partner: {
    mode: "partner",
    name: "Nirmala",
    role: "Pacar",
    addressTerm: "sayang",
    description: "Hangat & dekat · memanggilmu sayang",
    portraitSubtitle: "Hangat & dekat menemani harimu",
    greetingDay:
      "Hai, sayang. Gimana hari ini berjalan? Cerita pelan-pelan sama aku kalau ada yang lagi bikin pikiran penuh.",
    greetingNight:
      "Malam, sayang. Hari ini capek ya? Sini cerita pelan-pelan sebelum tidur, aku temenin.",
    composerPlaceholderNew:
      "Cerita ke Nirmala apa yang lagi kamu rasain, sayang...",
  },
  friend: {
    mode: "friend",
    name: "Lara",
    role: "Teman",
    addressTerm: "kamu",
    description: "Santai & setara · teman cerita",
    portraitSubtitle: "Teman ngobrol yang nyambung & santai",
    greetingDay:
      "Hai! Gimana hari kamu sejauh ini? Kalau ada yang pengin diceritain atau cuma mau ngobrol ringan, lempar aja ke sini.",
    greetingNight:
      "Malam! Kepalamu masih rame atau udah mulai reda? Cerita aja santai ke aku sebelum istirahat.",
    composerPlaceholderNew:
      "Ceritain aja ke Lara apa yang lagi muter di kepalamu...",
  },
  elder: {
    mode: "elder",
    name: "Baskara",
    role: "Bijak",
    addressTerm: "kamu",
    description: "Teduh & dewasa · sudut pandang jernih",
    portraitSubtitle: "Teduh & jernih menemani jedamu",
    greetingDay:
      "Selamat datang. Bagaimana suasana hati dan pikiranmu hari ini? Mari kita urai pelan-pelan bersama.",
    greetingNight:
      "Selamat malam. Apa yang paling terasa mengganjal di pikiranmu sebelum istirahat? Ceritakan saja dengan tenang.",
    composerPlaceholderNew:
      "Tulis pelan-pelan apa yang ingin kamu urai bersama Baskara...",
  },
};

export function resolvePersonaMode(mode?: string | null): PersonaMode {
  if (mode === "partner" || mode === "friend" || mode === "elder") {
    return mode;
  }
  return DEFAULT_PERSONA_MODE;
}

export function getPersonaProfile(
  mode?: string | null,
  overrides?: { agentName?: string | null; addressTerm?: string | null }
): PersonaProfile {
  const resolved = resolvePersonaMode(mode);
  const base = PERSONA_PROFILES[resolved];
  return {
    ...base,
    name: overrides?.agentName?.trim() || base.name,
    addressTerm: overrides?.addressTerm?.trim() || base.addressTerm,
  };
}

export const OFFICIAL_EMERGENCY_HOTLINES: CrisisCard = {
  title: "Kamu nggak harus menanggung ini sendirian",
  message:
    "DreamPsi adalah AI pendamping refleksi dan tidak dapat menggantikan pertolongan profesional pada situasi darurat atau krisis berat. Jika kamu merasa tidak aman, sangat kewalahan, atau memiliki dorongan menyakiti diri sendiri, tolong hubungi layanan resmi di bawah ini sekarang atau dekati orang yang kamu percaya.",
  hotlines: [
    {
      name: "Kemenkes Healing 119 (24 Jam, Gratis)",
      phone: "119 ext. 8",
      url: "https://www.healing119.id/",
      note: "Hubungi 119 lalu tekan ekstensi 8, atau akses layanan konseling WhatsApp melalui healing119.id.",
    },
    {
      name: "Layanan Darurat Medis / IGD Terdekat",
      phone: "119",
      url: null,
      note: "Jika berada dalam bahaya fisik langsung, segera menuju IGD rumah sakit atau Puskesmas terdekat.",
    },
  ],
};

export const MODALITY_LABELS: Record<string, { label: string; hint: string }> = {
  rapport_warmup: {
    label: "Sapaan & Pemanasan Hangat",
    hint: "Membangun rasa nyaman lewat obrolan ringan tanpa paksaan",
  },
  low_friction_scaffolding: {
    label: "Pancingan Ringan (MI)",
    hint: "Pilihan konkret & tebakan empatik agar mudah dijawab",
  },
  socratic_discovery: {
    label: "Eksplorasi Terarah (Socratic)",
    hint: "Pertanyaan lembut yang membantu melihat sudut pandang baru",
  },
  sfbt_scaling: {
    label: "Langkah Kecil & Kekuatan (SFBT)",
    hint: "Menemukan hal kecil yang sudah berhasil dan langkah ringan",
  },
  mi_oars: {
    label: "Eksplorasi Lembut (MI)",
    hint: "Pertanyaan terbuka & refleksi tanpa menghakimi",
  },
  cbt_reframe: {
    label: "Sudut Pandang Kognitif (CBT)",
    hint: "Mengurai pikiran yang terasa membebani dengan lembut",
  },
  act_defusion: {
    label: "Jarak & Penerimaan (ACT)",
    hint: "Memberi ruang bernapas dari pikiran yang berulang",
  },
  constructive_worry: {
    label: "Parkir Kekhawatiran",
    hint: "Mengakui rasa cemas sejenak lalu memarkirnya untuk besok",
  },
  good_thing: {
    label: "Apresiasi Hal Kecil",
    hint: "Menyeimbangkan hari lewat satu momen baik tanpa memaksa",
  },
  wind_down: {
    label: "Protokol Tenang Malam",
    hint: "Menjaga ketenangan menjelang istirahat",
  },
  bedtime_offload: {
    label: "Titip untuk Besok",
    hint: "Memarkir rencana besok agar kepala lebih lega",
  },
  crisis_protocol: {
    label: "Dukungan Keselamatan",
    hint: "Menghubungkan ke bantuan manusia profesional",
  },
};

export const VERIFICATION_SOURCE_LABELS: Record<string, string> = {
  golden_kb: "Katalog Kurasi",
  pubmed_live: "PubMed Live",
};

export const FEATURED_TOPIC_ORDER: string[] = [
  "bedtime_offload",
  "cognitive_offloading",
  "cbt_reframe",
  "act_defusion",
  "wind_down",
  "therapeutic_alliance",
  "mi_oars",
  "constructive_worry",
  "good_thing",
  "self_assessment",
  "sfbt_scaling",
  "anti_rumination",
];

export const TOPIC_TAG_LABELS: Record<string, string> = {
  bedtime_offload: "Rak Besok",
  cognitive_offloading: "Olah Pikiran",
  cbt_reframe: "Reframing CBT",
  act_defusion: "Defusi ACT",
  wind_down: "Tidur",
  sleep_hygiene: "Higiene Tidur",
  therapeutic_alliance: "Aliansi Aman",
  mi_oars: "Wawancara Empatik",
  low_friction_scaffolding: "Langkah Ringan",
  socratic_discovery: "Pertanyaan Terarah",
  daily_checkin: "Check-in Harian",
  constructive_worry: "Parkir Khawatir",
  good_thing: "Satu Hal Baik",
  gratitude: "Rasa Syukur",
  anti_rumination: "Jeda Pikiran",
  sfbt_scaling: "Skala Kekuatan",
  self_assessment: "Refleksi Mandiri",
  phq9: "Instrumen PHQ-9",
  gad7: "Instrumen GAD-7",
  case_formulation: "Peta Pola",
  pattern_mapping: "Pemetaan Pola",
  crisis_protocol: "Keselamatan 119",
  safety_gate: "Pengaman Krisis",
  ai_evidence: "Bukti AI Klinis",
  proactive_ai: "Sapaan Proaktif",
  psychological_safety: "Rasa Aman",
  active_listening: "Mendengar Aktif",
  reflective_listening: "Refleksi Empatik",
  memory_linking: "Keterhubungan Memori",
  self_disclosure: "Berbagi Cerita",
  rapport: "Kedekatan Awal",
  rapport_warmup: "Pemanasan Hangat",
  onboarding: "Pengenalan Awal",
  empathy: "Empati",
  rupture_repair: "Pemulihan Hubungan",
  cognitive_restructuring: "Penataan Pikiran",
  cognitive_change: "Perubahan Kognitif",
  stress_management: "Kelola Stres",
  acceptance: "Penerimaan",
  values: "Nilai Hidup",
  ambivalence: "Ragam Pertimbangan",
  measurement_based_care: "Pemantauan Terukur",
  weekly_review: "Tinjauan Mingguan",
  progress_tracking: "Jejak Perkembangan",
  ema: "Catatan Harian",
  anti_fatigue: "Anti Lelah",
  anti_sycophancy: "Kejujuran Sehat",
  over_reliance_prevention: "Kemandirian Sehat",
  ethics: "Etika Layanan",
  transparency: "Transparansi",
  motivational_interviewing: "Motivasi Mandiri",
  guiding_style: "Gaya Pendampingan",
  client_autonomy: "Otonomi Pengguna",
  autonomy_support: "Dukungan Otonomi",
  clinical_interviewing: "Wawancara Reflektif",
  relational_trust: "Kepercayaan",
  socratic_questioning: "Dialog Terarah",
  guided_discovery: "Penemuan Terpandu",
  sfbt: "Fokus Solusi",
  strengths_based: "Berbasis Kekuatan",
  exception_questions: "Momen Pengecualian",
  therapeutic_presence: "Kehadiran Tenang",
  non_coercive_persuasion: "Ajakan Tanpa Paksa",
  anti_repetition: "Variasi Alami",
  reflection_first: "Refleksi Utama",
  complex_reflection: "Refleksi Mendalam",
  stigma_free_disclosure: "Bebas Stigma",
  conversational_assessment: "Cek Ringan Alami",
  pubmed_live: "PubMed Live",
};

export function formatTopicTagLabel(rawTag: string): string {
  const mapped = TOPIC_TAG_LABELS[rawTag];
  if (mapped) return mapped;
  return rawTag
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function formatVerificationSourceLabel(rawSource: string): string {
  return VERIFICATION_SOURCE_LABELS[rawSource] ?? formatTopicTagLabel(rawSource);
}

export const ASSESSMENT_SCORE_OPTIONS = [
  { value: 0, label: "Tidak sama sekali" },
  { value: 1, label: "Beberapa hari" },
  { value: 2, label: "Lebih dari separuh waktu" },
  { value: 3, label: "Hampir setiap hari" },
];

export const PHQ9_QUESTIONS: string[] = [
  "Kurang minat atau rasa senang dalam melakukan berbagai hal",
  "Merasa murung, sedih, atau putus asa",
  "Sulit tidur atau mudah terbangun, atau justru terlalu banyak tidur",
  "Merasa lelah atau kurang bertenaga",
  "Nafsu makan berkurang atau makan berlebihan",
  "Merasa buruk tentang diri sendiri, merasa gagal, atau merasa mengecewakan diri/keluarga",
  "Sulit berkonsentrasi pada sesuatu, misalnya saat membaca atau menonton",
  "Bergerak atau berbicara jauh lebih lambat dari biasanya, atau sebaliknya merasa sangat gelisah sehingga terus bergerak",
  "Terlintas pikiran bahwa lebih baik tiada, atau keinginan untuk menyakiti diri sendiri dengan cara tertentu",
];

export const GAD7_QUESTIONS: string[] = [
  "Merasa gugup, cemas, atau tegang",
  "Tidak mampu menghentikan atau mengendalikan rasa khawatir",
  "Terlalu mengkhawatirkan berbagai hal yang berbeda",
  "Sulit merasa santai atau rileks",
  "Merasa sangat gelisah sehingga sulit untuk duduk tenang",
  "Mudah kesal atau cepat tersinggung",
  "Merasa takut seolah-olah sesuatu yang buruk mungkin terjadi",
];

export const MOOD_SCALE_LABELS: Record<number, string> = {
  1: "Berat / Murung",
  2: "Agak Lelah",
  3: "Netral / Biasa",
  4: "Cukup Tenang",
  5: "Hangat / Lega",
};

export const AROUSAL_SCALE_LABELS: Record<number, string> = {
  1: "Sangat Rileks",
  2: "Tenang",
  3: "Sedang",
  4: "Agak Tegang",
  5: "Pikiran Ramai / Tegang",
};

export const SLEEP_READINESS_LABELS: Record<number, string> = {
  1: "Masih Terjaga",
  2: "Belum Terlalu Ngantuk",
  3: "Mulai Siap Istirahat",
  4: "Cukup Mengantuk",
  5: "Siap Tidur",
};

export const INDONESIAN_TIMEZONES = [
  { value: "Asia/Jakarta", label: "WIB — Asia/Jakarta" },
  { value: "Asia/Makassar", label: "WITA — Asia/Makassar" },
  { value: "Asia/Jayapura", label: "WIT — Asia/Jayapura" },
];
