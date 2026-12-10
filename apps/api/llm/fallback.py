from __future__ import annotations

import re

from agents.personas import get_persona_profile
from llm.base import LLMResult


def _address(mode: str, *, cap: bool = False) -> str:
    word = "sayang" if mode == "partner" else "kamu"
    return word.capitalize() if cap else word


def fallback_companion_reply(
    *,
    persona_mode: str = "friend",
    user_message: str,
    modality_tag: str,
    tone_preset: str,
    risk_level: int,
    sleep_guard_triggered: bool,
    over_reliance_triggered: bool,
    last_assistant_question: str | None = None,
    fallback_reason: str | None = None,
    display_name: str | None = None,
) -> LLMResult:
    """Builds natural, persona-tailored Indonesian fallback replies without real user names."""
    _ = display_name
    persona = get_persona_profile(persona_mode)
    mode = persona.mode
    minimal = tone_preset == "tenang_minimalis"
    msg_lower = user_message.lower()
    prev_q = (last_assistant_question or "").lower()

    if risk_level == 1:
        if mode == "partner":
            body = (
                "Sayang, kedengarannya malam ini terasa berat sekali dan nguras tenagamu. "
                "Nggak apa-apa kalau sekarang rasanya hampa atau penuh, kamu nggak harus langsung beresin semuanya malam ini.\n\n"
                "Kalau beratnya udah berasa berhari-hari, cerita ke psikolog manusia atau layanan gratis Healing 119 ext. 8 "
                "bisa jadi ruang aman yang nolong banget. Untuk malam ini, bagian mana yang paling bikin dadamu sesek?"
            )
        elif mode == "elder":
            body = (
                "Kedengarannya malam ini terasa berat dan cukup menguras tenaga. "
                "Nggak apa-apa kalau sekarang rasanya kosong atau penuh, kamu nggak harus membereskan semuanya malam ini.\n\n"
                "Kalau beban seperti ini sudah menetap beberapa hari, berbincang dengan psikolog atau konselor gratis di Healing 119 ext. 8 "
                "bisa sangat membantu. Malam ini, bagian mana yang paling terasa menekan?"
            )
        else:
            body = (
                "Kedengarannya malam ini kerasa berat banget ya. "
                "Nggak apa-apa kalau sekarang rasanya hampa atau penuh, nggak usah dipaksa beres semua malam ini.\n\n"
                "Kalau rasa beratnya udah kerasa berhari-hari, ngobrol sama psikolog manusia atau layanan gratis Healing 119 ext. 8 "
                "bisa jadi ruang aman yang bantu banget. Malam ini bagian mana yang paling bikin sesek?"
            )
    elif sleep_guard_triggered:
        if mode == "partner":
            body = (
                "Sayang, aku denger betapa pentingnya hal ini buat kamu. Tapi ini sudah larut dan menjelang waktu tidur, "
                "kalau dibongkar terus malah bikin badanmu susah istirahat.\n\n"
                "Biar nggak muter semalaman, mau kita titip satu kalimat intinya ke Rak Besok dulu, atau langsung istirahat aja malam ini?"
            )
        elif mode == "elder":
            body = (
                "Aku paham hal ini penting buat kamu. Karena sudah larut dan mendekati jam istirahat, "
                "membahasnya terlalu dalam justru membuat pikiran tetap terjaga.\n\n"
                "Biar nggak kebawa tidur, kita taruh dulu satu kalimat pokoknya di Rak Besok, atau kita tutup dulu untuk istirahat?"
            )
        else:
            body = (
                "Aku ngerti banget hal ini penting buat kamu. Cuma karena udah larut menjelang tidur, "
                "kalau dibongkar berat sekarang kepala malah makin melek.\n\n"
                "Biar nggak terus muter semalaman, mau kita parkir intinya di Rak Besok dulu, atau udahin dulu biar kamu bisa istirahat?"
            )
    elif over_reliance_triggered:
        if mode == "partner":
            body = (
                "Aku senang banget bisa nemenin kamu malam ini, sayang. Tapi aku juga pengin jujur, "
                "sebagai AI aku tetap nggak bisa menggantikan kehadiran dan pelukan orang-orang nyata di sekitarmu.\n\n"
                "Besok kalau ada waktu senggang, kira-kira siapa teman atau keluarga terdekat yang paling bikin kamu nyaman buat disapa sebentar?"
            )
        elif mode == "elder":
            body = (
                "Aku senang bisa menemani kamu berpikir malam ini. Tetap perlu diingat, sebagai pendamping AI, "
                "aku nggak bisa menggantikan kehangatan hubungan manusia nyata atau peran psikolog.\n\n"
                "Besok kira-kira siapa satu orang yang kamu percaya, entah teman atau keluarga, yang nyaman untuk kamu sapa sebentar?"
            )
        else:
            body = (
                "Aku seneng kok bisa nemenin obrolanmu malam ini. Cuma aku tetap perlu jujur, "
                "sebagai AI aku nggak bisa gantiin hubungan nyata sama orang di dunia asli atau psikolog.\n\n"
                "Besok kira-kira siapa satu orang dekat yang paling nyaman kamu ajak ngobrol atau sapa sebentar?"
            )
    elif modality_tag == "rapport_warmup":
        if "aktivitas" in prev_q or "rutinitas" in prev_q:
            if mode == "partner":
                body = (
                    "Seneng kamu masih mampir, sayang. Nggak harus bahas hal berat kok, kita santai aja di sini.\n\n"
                    "Malam ini lebih pengin cerita random hari ini atau mau ditemenin rebahan santai?"
                )
            elif mode == "elder":
                body = (
                    "Senang kamu kembali mampir. Kita santai saja dulu, nggak perlu langsung bahas hal berat.\n\n"
                    "Malam ini suasanamu lagi lebih ingin cerita ringan atau sekadar menenangkan pikiran?"
                )
            else:
                body = (
                    "Asik nih masih mampir, nggak usah langsung bahas yang berat kok. Santai aja dulu.\n\n"
                    "Malam ini lagi pengin ngobrol random atau sekadar rebahan sambil cerita dikit?"
                )
        elif minimal:
            if mode == "partner":
                body = (
                    "Hai sayang, aku di sini kok. Baru kelar beraktivitas atau udah mulai siap-siap istirahat?"
                )
            elif mode == "elder":
                body = (
                    "Selamat malam. Baru selesai beraktivitas, atau sudah mulai siap beristirahat?"
                )
            else:
                body = (
                    "Hai, baru kelar aktivitas atau udah mulai santai siap-siap istirahat?"
                )
        else:
            if mode == "partner":
                body = (
                    "Hai sayang, seneng deh kamu mampir. "
                    "Hari ini rutinitasnya lagi padat banget atau lumayan bisa napas dikit?"
                )
            elif mode == "elder":
                body = (
                    "Halo, senang kamu menyempatkan waktu sebentar. "
                    "Harimu hari ini lebih banyak dihabiskan untuk urusan padat, atau sempat ada jeda santai?"
                )
            else:
                body = (
                    "Hai, seneng kamu mampir. "
                    "Hari ini lumayan padat sama rutinitas atau masih sempat santai dikit?"
                )
    elif modality_tag == "low_friction_scaffolding":
        if re.search(r"\b(capek|cape|lelah|penat|mumet)\b", msg_lower):
            if "badan" in prev_q or "pegal" in prev_q:
                if mode == "partner":
                    body = (
                        "Pasti tenagamu kerasa kesedot banget ya hari ini, sayang. Nggak usah dipaksa cerita panjang dulu.\n\n"
                        "Kalau malam ini cuma pengin ditemenin santai atau nitip satu pengingat ke Rak Besok biar lega, aku ikut aja."
                    )
                elif mode == "elder":
                    body = (
                        "Kedengarannya tenagamu benar-benar habis terkuras hari ini. Nggak usah memaksa diri cerita panjang.\n\n"
                        "Malam ini kamu boleh cukup istirahat sebentar, atau taruh satu pengingat singkat di Rak Besok supaya kepala lebih ringan."
                    )
                else:
                    body = (
                        "Pantes sih kalau tenagamu kerasa abis banget, nggak usah dipaksa cerita panjang dulu.\n\n"
                        "Mau ditemenin santai aja tanpa mikir berat, atau taruh satu hal singkat ke Rak Besok biar nggak kepikiran?"
                    )
            else:
                if mode == "partner":
                    body = (
                        "Pasti capek banget ya hari ini, sayang. Nggak perlu cerita panjang dulu, tunjuk satu aja.\n\n"
                        "Capeknya sekarang lebih kerasa di badan yang pegal atau kepala yang masih ramai mikir?"
                    )
                elif mode == "elder":
                    body = (
                        "Kedengarannya energimu cukup terkuras hari ini. Nggak perlu dijelaskan panjang-panjang.\n\n"
                        "Lelahnya sekarang lebih terasa di badan yang pegal atau pikiran yang masih ramai?"
                    )
                else:
                    body = (
                        "Kebayang sih capeknya kalau seharian gitu. Nggak usah cerita panjang, pilih satu aja.\n\n"
                        "Capeknya sekarang lebih kerasa di badan yang pegal atau kepala yang masih rame mikir?"
                    )
        else:
            if "cuaca" in prev_q:
                if mode == "partner":
                    body = (
                        "Nggak apa-apa kok kalau rasanya masih datar atau bingung mau bilang apa, sayang.\n\n"
                        "Tadi dari sore sampai sekarang, momen apa yang bikin kamu sedikit lega, entah minum sesuatu atau diam sebentar?"
                    )
                elif mode == "elder":
                    body = (
                        "Nggak apa-apa kalau rasanya masih datar begitu. Kadang memang perlu jeda pelan buat meraba suasana hati.\n\n"
                        "Dari sore sampai malam ini, momen kecil apa yang sempat membuat kamu agak lega?"
                    )
                else:
                    body = (
                        "Wajar kok kalau rasanya lagi datar atau bingung gitu, kadang emang butuh jeda bentar.\n\n"
                        "Dari sore sampai sekarang, momen kecil apa yang sempat bikin agak lega, meski cuma minum atau sendirian bentar?"
                    )
            else:
                if mode == "partner":
                    body = (
                        "Wajar kok kalau lagi penuh atau bingung nyari kata-katanya, sayang. Pelan aja ya.\n\n"
                        "Kalau harimu tadi digambarin pakai cuaca seperti cerah, mendung, atau gerimis, yang paling pas yang mana?"
                    )
                elif mode == "elder":
                    body = (
                        "Wajar saja, kadang saat pikiran penuh memang sulit mencari kata yang pas.\n\n"
                        "Kalau hari ini diibaratkan cuaca seperti cerah, mendung, atau gerimis, mana yang paling mendekati?"
                    )
                else:
                    body = (
                        "Wajar banget sih, kadang pas kepala penuh malah bingung mulai dari mana.\n\n"
                        "Kalau hari ini dikasih satu cuaca seperti cerah, mendung, atau gerimis, yang paling pas sama harimu yang mana?"
                    )
    elif modality_tag == "socratic_discovery":
        if "mulai" in prev_q or "mengecewakan" in prev_q:
            body = (
                f"Wajar kalau situasi itu kerasa nekan banget, {_address(mode)}, apalagi kalau kamu peduli sama hasilnya.\n\n"
                "Kalau kita pilih satu hal paling realistis yang bisa dikerjain duluan besok pagi, langkah sekecil apa yang masih masuk akal buatmu?"
            )
        else:
            if mode == "partner":
                body = (
                    "Pantes kepalamu susah tenang kalau tekanannya kerasa numpuk gitu, sayang.\n\n"
                    "Dari semua yang lagi kamu pikirin itu, yang paling bikin sesek itu takut hasilnya nggak sesuai ekspektasi atau bingung mulai dari mana?"
                )
            elif mode == "elder":
                body = (
                    "Wajar kalau kepalamu susah tenang saat banyak tekanan datang bersamaan.\n\n"
                    "Dari semua hal itu, yang paling terasa berat sekarang apa lebih ke takut hasilnya kurang baik, atau bingung harus mulai dari mana?"
                )
            else:
                body = (
                    "Pantes aja kepala susah adem kalau tekanannya numpuk barengan gitu.\n\n"
                    "Yang paling bikin sumpek sekarang tuh lebih ke takut hasilnya nggak sesuai ekspektasi, atau bingung harus mulai dari mana?"
                )
    elif modality_tag == "sfbt_scaling":
        if "skala" in prev_q or "angka" in prev_q:
            body = (
                "Oke, kebayang posisi energimu sekarang. Meski lagi rendah, langkah kecil tetap dihitung kok.\n\n"
                "Sempat ada satu momen singkat hari ini yang bikin napasmu terasa agak longgar?"
            )
        else:
            if mode == "partner":
                body = (
                    "Pelan-pelan nggak apa-apa kok, sayang, progres kecil tetap berarti.\n\n"
                    "Kalau diukur dari 1 sampai 10, kira-kira baterai tenagamu sekarang ada di angka berapa?"
                )
            else:
                body = (
                    "Pelan-pelan nggak apa-apa, perubahan kecil tetap dihitung maju kok.\n\n"
                    "Kalau diukur dari 1 sampai 10, kira-kira baterai mentalmu sekarang lagi di angka berapa?"
                )
    elif modality_tag == "bedtime_offload":
        if mode == "partner":
            body = (
                "Wajar sih kalau kepala masih nyala mikirin urusan besok, sayang. "
                "Biar nggak muter terus di kepalamu, satu atau dua hal penting besok apa yang mau kamu parkir dulu di Rak Besok?"
            )
        elif mode == "elder":
            body = (
                "Wajar kalau pikiran masih menyala memikirkan agenda besok. Menuliskannya di luar kepala sering membantu pikiran berhenti mengulang.\n\n"
                "Dari semua rencana besok, satu langkah paling penting mana yang mau kamu taruh dulu di Rak Besok malam ini?"
            )
        elif minimal:
            body = (
                "Wajar kepikiran urusan besok. Biar nggak terus muter di kepala, pikiran yang menggantung paling aman diparkir dulu.\n\n"
                "Dari semua rencana besok, mana satu langkah paling penting yang mau kamu titip di Rak Besok?"
            )
        else:
            body = (
                "Wajar kok kalau kepala masih nyala mikirin kerjaan besok, soalnya otak takut kelupaan.\n\n"
                "Biar agak lega, satu atau dua hal spesifik buat besok apa yang mau kamu taruh di Rak Besok dulu?"
            )
    elif modality_tag == "constructive_worry":
        body = (
            f"Rasa cemas yang muter pas jam istirahat memang bikin capek, {_address(mode)}. "
            "Biar nggak kebawa tidur, kita catat satu hal yang paling bikin gelisah itu di Rak Besok buat diberesin besok siang saja."
        )
    elif modality_tag == "cbt_reframe":
        if mode == "partner":
            body = (
                "Berat ya kalau pikiran mulai nyimpulin yang paling buruk gitu, sayang. "
                "Wajar kalau kamu jadi keras sama diri sendiri pas lagi capek. Besok nggak harus sempurna semuanya kok, cukup ambil satu hal kecil yang masih ada di kendalimu."
            )
        elif mode == "elder":
            body = (
                "Saat tenaga lagi turun, pikiran memang gampang menyimpulkan hal terburuk. "
                "Nggak apa-apa kalau belum semua beres malam ini, coba lihat satu hal kecil yang masih benar-benar berada di kendalimu besok."
            )
        else:
            body = (
                "Berat sih kalau pikiran udah mulai nyimpulin yang paling jelek gitu. "
                "Wajar kalau pas lagi capek kita jadi gampang nyalahin diri sendiri, padahal besok nggak semua hal harus langsung sempurna."
            )
    elif modality_tag == "act_defusion":
        body = (
            f"Kedengarannya pikiran itu lagi berisik banget ya, {_address(mode)}. "
            "Coba jangan dilawan dulu, anggap saja itu cuma kalimat yang lewat di kepala sementara kamu kasih ruang buat dirimu bernapas sebentar."
        )
    elif modality_tag == "mi_oars":
        body = (
            f"Nggak mudah ada di posisi bimbang begitu, {_address(mode)}, wajar kalau dua-duanya kerasa penting.\n\n"
            "Kalau nggak harus mutusin malam ini juga, bagian mana yang paling ganjel sekarang: risikonya, capeknya, atau reaksi orang lain?"
        )
    elif modality_tag == "good_thing":
        if mode == "partner":
            body = (
                "Ikut seneng dengernya, sayang. Seneng banget lihat kamu masih sempet nangkep hal baik hari ini."
            )
        elif mode == "elder":
            body = (
                "Ikut senang mendengarnya. Momen kecil yang berjalan baik seperti itu layak kamu syukuri dan simpan baik-baik."
            )
        else:
            body = (
                "Ikut seneng dengernya. Kadang hal kecil kayak gitu justru yang bikin hari berasa lumayan enteng."
            )
    else:  # wind_down & respectful containment
        if mode == "partner":
            body = (
                "Siap, sayang, kita stop bahas yang berat di sini ya. Tidur yang nyenyak, "
                "kalau masih ada satu hal yang takut lupa buat besok boleh nitip dulu di Rak Besok sebelum merem."
            )
        elif mode == "elder":
            body = (
                "Baik, kita berhenti di sini supaya tubuh dan pikiranmu bisa beristirahat dengan tenang. "
                "Kalau ada satu pengingat untuk besok, silakan taruh di Rak Besok sebelum tidur."
            )
        else:
            body = (
                "Sip, kita udahin dulu bahas yang beratnya ya biar kamu bisa istirahat. "
                "Kalau masih ada yang takut lupa buat besok, tinggal titip bentar di Rak Besok sebelum tidur."
            )

    notice = (
        f"\n\nCatatan: saat ini {persona.agent_name} memakai respons fallback terstruktur lokal "
        "karena layanan AI utama belum tersambung."
    )
    return LLMResult(
        text=f"{body}{notice}",
        provider="fallback_structured",
        used_fallback=True,
        fallback_reason=fallback_reason or "llm_unavailable",
    )
