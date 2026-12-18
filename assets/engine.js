/**
 * SiPeTa-X — Deterministic Scoring Engine, Master Data & Detailed AI Prompt Builder
 * 100% Non-AI untuk perhitungan skor, 9-Box, gerbang lintas bidang, dan status kesiapan.
 * Rumus identik dengan Google Sheet '02_Penilaian'.
 * Input kompetensi 3 penilai: BULAT 1–4 -> Output agregat: DESIMAL 2 angka.
 * Input KPI Semester 1 & 2: DESIMAL 1,00–4,00 (indeks resmi HR).
 */
(function (global) {
  "use strict";

  var SCALE_DESC = [
    { n: 1, title: "Belum Memenuhi", en: "Developing", desc: "Belum memahami prosedur inti jabatan target; butuh arahan penuh; tidak dapat bertindak mandiri saat insiden atau interaksi klien.", note: "Di bawah standar" },
    { n: 2, title: "Memenuhi Sebagian", en: "Approaching", desc: "Mampu menjalankan tugas rutin dengan supervisi, namun belum konsisten menangani kasus kompleks, serangan siber kritis, atau negosiasi klien bank.", note: "Perlu mentoring/diklat" },
    { n: 3, title: "Memenuhi Standar", en: "Proficient / Target", desc: "Mampu bekerja mandiri, akurat, dan konsisten sesuai standar ISO/SLA 100% atau target revenue.", note: "Ambang minimum & gerbang", target: true },
    { n: 4, title: "Melampaui Standar", en: "Role Model", desc: "Menguasai tingkat lanjut pada situasi krisis/strategis, mampu membimbing rekan (mentor), dan menjadi rujukan keputusan unit.", note: "Kandidat unggulan" }
  ];

  var RATER_WEIGHTS = { mgr: 0.45, up: 0.35, peer: 0.20 };
  var SPREAD_ANOMALY_THRESHOLD = 2; // >= 2 tingkat pada input bulat 1-4 (setara > 1,50)

  var JOBS = {
    NET: {
      id: "NET",
      title: "Network & Cyber Incident Handler",
      short: "Jaringan & Siber",
      unit: "Unit Operasi Jaringan",
      track: "Teknis",
      kpiLabel: "Zero gangguan & SLA 100% (2 semester)",
      pic: "Kepala SDM & Manajer Jaringan",
      competencies: [
        {
          code: "N1", short: "Insiden Siber", full: "Penanganan Insiden Siber & Mitigasi Ancaman",
          weight: 0.35, gate: true, target: 3.0,
          mentorRole: "Senior Network Security Architect",
          weeks: "6–8 minggu",
          mentoring: "Simulasi tanggap insiden siber & playbook mitigasi malware bersama Senior Network Security Architect",
          kpiSuccess: "Mampu menyelesaikan 3 skenario simulasi isolasi insiden siber tanpa eskalasi terlambat (SLA 100%) dan skor N1 ulang >= 3,00.",
          bars: {
            1: "Hanya mengenali indikator peringatan merah; belum memahami langkah isolasi ancaman.",
            2: "Mampu melakukan triase awal sesuai checklist, tetapi perlu arahan penuh saat mitigasi serangan aktif.",
            3: "Mengisolasi dan memitigasi insiden siber/malware secara mandiri sesuai playbook sebelum menyebar (SLA 100%).",
            4: "Memimpin penanganan krisis siber kompleks, menyempurnakan playbook, dan membimbing rekan menangani ancaman."
          }
        },
        {
          code: "N2", short: "Keandalan Jaringan", full: "Arsitektur & Keandalan Jaringan Transaksi (ISO & SLA)",
          weight: 0.25, gate: false, target: 3.0,
          mentorRole: "Lead Infrastructure & ISO PIC",
          weeks: "4 minggu",
          mentoring: "Diklat standar ISO keandalan jaringan transaksi & tinjauan prosedur failover",
          kpiSuccess: "Lulus tinjauan arsitektur failover & audit kepatuhan SOP jaringan (skor N2 ulang >= 3,00).",
          bars: {
            1: "Belum memahami alur jaringan transaksi, kontrol penyaringan data, maupun prosedur failover.",
            2: "Menjalankan pemantauan rutin sesuai SOP, tetapi butuh supervisi saat konfigurasi atau gangguan keandalan.",
            3: "Menjaga keandalan jaringan transaksi (zero gangguan) serta mematuhi standar ISO dan prosedur failover secara mandiri.",
            4: "Merancang optimasi arsitektur failover, mencegah titik rawan sejak dini, dan menjadi rujukan audit ISO jaringan."
          }
        },
        {
          code: "N3", short: "Keputusan Kritis", full: "Analisis Akar Masalah & Keputusan Teknis Kritis",
          weight: 0.20, gate: false, target: 3.0,
          mentorRole: "Manajer Operasi Jaringan",
          weeks: "4 minggu",
          mentoring: "Mentoring studi kasus Root-Cause Analysis (RCA) & standarisasi dokumentasi eskalasi",
          kpiSuccess: "Menyusun 2 laporan RCA insiden historis secara lengkap, runtut, dan disetujui Manajer + Atasan +1.",
          bars: {
            1: "Belum mampu menelusuri penyebab gangguan; keputusan teknis masih sepenuhnya bergantung pada atasan.",
            2: "Mengidentifikasi gejala awal dan mencatat log, namun analisis akar masalah (RCA) dan eskalasi belum runtut.",
            3: "Menyusun RCA secara akurat, mengambil keputusan teknis cepat di bawah tekanan, dan mendokumentasikan eskalasi rapi.",
            4: "Menyelesaikan akar masalah lintas sistem secara tuntas dan menjadikan temuan RCA sebagai pencegahan berkelanjutan."
          }
        },
        {
          code: "N4", short: "Koordinasi Unit", full: "Potensi Kepemimpinan, Koordinasi Lintas Unit & Belajar",
          weight: 0.20, gate: false, target: 3.0,
          mentorRole: "Manajer Operasi & PIC Sales/Billing",
          weeks: "4 minggu",
          mentoring: "Mentoring kepemimpinan 4 minggu & simulasi komunikasi eskalasi insiden lintas unit",
          kpiSuccess: "Memimpin minimal 2 rapat koordinasi eskalasi lintas unit dengan checklist komunikasi lengkap dan umpan balik positif rekan.",
          bars: {
            1: "Bekerja pasif dalam tugas sempit; belum efektif berkomunikasi atau berkoordinasi dengan unit lain.",
            2: "Berpartisipasi dalam rapat lintas unit bila diminta, tetapi koordinasi eskalasi masih perlu dibantu atasan.",
            3: "Aktif menyelaraskan informasi eskalasi ke unit terkait (termasuk sales/billing) dan cepat menyerap pembelajaran baru.",
            4: "Memimpin koordinasi lintas unit saat insiden kritis, mendorong kolaborasi tim, dan aktif membina rekan junior."
          }
        }
      ]
    },
    SALES: {
      id: "SALES",
      title: "Account / Billing Relationship Officer",
      short: "Relasi Bank",
      unit: "Unit Layanan Transaksi Bank",
      track: "Sales",
      kpiLabel: "Ketercapaian revenue & layanan billing (2 semester)",
      pic: "Kepala SDM & Manajer Sales",
      competencies: [
        {
          code: "S1", short: "Relasi Bank", full: "Komunikasi Bisnis, Negosiasi & Relasi Mitra Perbankan",
          weight: 0.35, gate: true, target: 3.0,
          mentorRole: "Senior Account Manager Perbankan",
          weeks: "8 minggu",
          mentoring: "Mentoring negosiasi B2B perbankan & shadowing pertemuan klien bank",
          kpiSuccess: "Menyelesaikan 4 kali shadowing rapat bank, 2 simulasi negosiasi komersial, dan mencapai skor S1 ulang >= 3,00.",
          bars: {
            1: "Belum memiliki pengalaman komunikasi bisnis B2B atau interaksi formal dengan mitra perbankan.",
            2: "Mampu mendampingi komunikasi rutin klien, tetapi belum percaya diri memimpin negosiasi atau menangani keberatan bank.",
            3: "Berkomunikasi bisnis secara persuasif, menjaga relasi mitra bank, dan memimpin negosiasi kontrak secara mandiri.",
            4: "Menjadi mitra strategis dipercaya klien bank, menuntaskan negosiasi bernilai tinggi, dan membimbing tim account."
          }
        },
        {
          code: "S2", short: "Billing & Revenue", full: "Pengelolaan Billing, Kontrak & Penyelarasan Target Revenue",
          weight: 0.25, gate: false, target: 3.0,
          mentorRole: "Lead Billing & Commercial Operations",
          weeks: "4–6 minggu",
          mentoring: "Diklat manajemen kontrak billing, rekonsiliasi transaksi, & pemantauan SLA komersial",
          kpiSuccess: "Menyusun 1 simulasi proyeksi revenue & rekonsiliasi billing bulanan tanpa selisih dan lulus uji kasus kontrak.",
          bars: {
            1: "Belum memahami struktur kontrak layanan billing, siklus penagihan, maupun keterkaitannya dengan target revenue.",
            2: "Membantu pengecekan administratif billing rutin dengan supervisi; belum konsisten memantau deviasi revenue.",
            3: "Mengelola kontrak, rekonsiliasi billing tanpa selisih, serta memantau SLA komersial dan target revenue secara mandiri.",
            4: "Mengoptimalkan portofolio billing dan retensi revenue melampaui target secara konsisten lintas akun perbankan."
          }
        },
        {
          code: "S3", short: "Paham Teknis", full: "Pemahaman Layanan Teknis & Pemecahan Masalah Klien",
          weight: 0.20, gate: false, target: 3.0,
          mentorRole: "Lead Network Operations",
          weeks: "2–4 minggu",
          mentoring: "Orientasi alur penyaringan data transaksi & layanan gateway bersama tim Network",
          kpiSuccess: "Mampu menjelaskan alur gangguan transaksi kepada klien non-teknis secara akurat dalam roleplay.",
          bars: {
            1: "Belum memahami alur dasar layanan jaringan dan penyaringan data transaksi yang ditawarkan ke klien.",
            2: "Mengetahui fitur layanan secara umum, namun kesulitan menerjemahkan gangguan teknis ke bahasa bisnis klien.",
            3: "Memahami alur layanan transaksi secara utuh dan menjelaskan solusi gangguan teknis ke klien bank secara akurat.",
            4: "Menghubungkan kebutuhan klien dengan kapabilitas teknis jaringan untuk mencegah eskalasi dan membuka solusi bernilai tambah."
          }
        },
        {
          code: "S4", short: "Kolaborasi", full: "Potensi Kepemimpinan, Kolaborasi Lintas Unit & Belajar",
          weight: 0.20, gate: false, target: 3.0,
          mentorRole: "Manajer Sales Perbankan",
          weeks: "4 minggu",
          mentoring: "Mentoring kepemimpinan komersial & penugasan proyek kolaborasi lintas bidang",
          kpiSuccess: "Mengelola 1 inisiatif koordinasi tindak lanjut keluhan klien bersama tim teknis tepat waktu.",
          bars: {
            1: "Cenderung bekerja sendiri pada tugas administratif; kurang inisiatif berkoordinasi dengan tim teknis.",
            2: "Berkoordinasi dengan tim teknis saat diminta, namun tindak lanjut keluhan klien lintas unit belum konsisten.",
            3: "Aktif menjembatani tim sales/billing dan jaringan agar isu klien tuntas tepat waktu serta terbuka belajar peran baru.",
            4: "Memimpin inisiatif kolaborasi lintas bidang, menggerakkan rekan mencapai target bersama, dan siap menjadi mentor."
          }
        }
      ]
    }
  };

  var NINE_BOX = [
    { key: "Rendah-Tinggi", num: 5, name: "Potensi Tinggi",  zone: "",         perf: "Rendah", pot: "Tinggi", row: 1, col: 4 },
    { key: "Sedang-Tinggi", num: 8, name: "Calon Bintang",   zone: "z-rising", perf: "Sedang", pot: "Tinggi", row: 1, col: 5 },
    { key: "Tinggi-Tinggi", num: 9, name: "Star",            zone: "z-star",   perf: "Tinggi", pot: "Tinggi", row: 1, col: 6 },
    { key: "Rendah-Sedang", num: 2, name: "Perlu Arah",      zone: "",         perf: "Rendah", pot: "Sedang", row: 2, col: 4 },
    { key: "Sedang-Sedang", num: 6, name: "Core Talent",     zone: "z-core",   perf: "Sedang", pot: "Sedang", row: 2, col: 5 },
    { key: "Tinggi-Sedang", num: 7, name: "High Performer",  zone: "z-perf",   perf: "Tinggi", pot: "Sedang", row: 2, col: 6 },
    { key: "Rendah-Rendah", num: 1, name: "Perlu Pembinaan", zone: "z-low",    perf: "Rendah", pot: "Rendah", row: 3, col: 4 },
    { key: "Sedang-Rendah", num: 3, name: "Kontributor",     zone: "",         perf: "Sedang", pot: "Rendah", row: 3, col: 5 },
    { key: "Tinggi-Rendah", num: 4, name: "Spesialis Andal", zone: "",         perf: "Tinggi", pot: "Rendah", row: 3, col: 6 }
  ];

  var AI_CHECKS = [
    "Bebas data pribadi (nama, NIK, kontak, gaji)",
    "Sesuai catatan & skor (tanpa halusinasi)",
    "Bahasa objektif & bebas bias",
    "Jadwal, durasi, & mentor realistis",
    "Bukan keputusan promosi final [FT-10]"
  ];

  var ROLES = {
    HR:        { id: "HR",        label: "Tim HR (Admin)",          short: "Tim HR",          desc: "Akses penuh (admin override) seluruh unit & semua kolom penilai (Mgr/Atasan+1/Rekan), verifikasi KPI & tes, + Baru, kalibrasi/Berita Acara, Mentoring AI, pengesahan, arsip, & hapus." },
    MGR_NET:   { id: "MGR_NET",   label: "Manajer Unit (Teknis)",   short: "Manajer Teknis",  desc: "Hanya melihat kandidat rumpun Teknis/NET; mengisi kolom Manajer (45%), simulasi What-If, Mentoring AI unit Teknis, & ajukan tiket kalibrasi." },
    MGR_SALES: { id: "MGR_SALES", label: "Manajer Unit (Sales)",    short: "Manajer Sales",   desc: "Hanya melihat kandidat rumpun Sales/SALES; mengisi kolom Manajer (45%), simulasi What-If, Mentoring AI unit Sales, & ajukan tiket kalibrasi." },
    UP_NET:    { id: "UP_NET",    label: "Atasan +1 (Teknis)",      short: "Atasan +1",       desc: "Hanya melihat kandidat rumpun Teknis/NET; mengisi kolom Atasan +1 (35%), simulasi What-If, Mentoring AI unit Teknis, & ajukan tiket kalibrasi." },
    EMP:       { id: "EMP",       label: "Karyawan (KND-001)",      short: "Karyawan",        desc: "Hanya melihat ringkasan pribadi KND-001, pedoman rubrik, dan dapat mengajukan koreksi/banding pribadi (SLA 5 HK)." },
    AUD:       { id: "AUD",       label: "Pimpinan / Auditor ISO",  short: "Auditor ISO",     desc: "Mode hanya baca (read-only) untuk meninjau dasbor KPI, 9-Box, daftar aktif/arsip, log audit, dan mengunduh CSV/Cetak." }
  };

  function getDefaultCandidates() {
    return [
      {
        code: "KND-001", originRole: "Senior Network Engineer", originTrack: "Teknis", targetJob: "NET",
        kpi1: 3.60, kpi2: 3.80, kpiVerified: "Ya", internalTest: "Lulus",
        scores: [{mgr:4,up:4,peer:3},{mgr:4,up:3,peer:4},{mgr:3,up:3,peer:4},{mgr:3,up:3,peer:2}],
        notes: "Respons cepat menahan insiden malware sebelum menyebar ke jaringan internal; menjaga SLA 100% dan zero gangguan dua semester; perlu penguatan koordinasi eskalasi rapat lintas unit bersama tim sales.",
        decision: "Belum Disahkan", decisionBy: "—", updatedAt: "2026-12-17 00:30", updatedBy: "System Seed"
      },
      {
        code: "KND-002", originRole: "Senior Billing Executive", originTrack: "Sales", targetJob: "SALES",
        kpi1: 3.50, kpi2: 3.70, kpiVerified: "Ya", internalTest: "Lulus",
        scores: [{mgr:4,up:4,peer:4},{mgr:4,up:4,peer:3},{mgr:3,up:3,peer:3},{mgr:3,up:3,peer:4}],
        notes: "Target revenue layanan billing terlampaui (>105%) selama dua semester berturut-turut; dipercaya memimpin rekonsiliasi transaksi mitra perbankan; seluruh kompetensi inti memenuhi/melampaui standar.",
        decision: "Belum Disahkan", decisionBy: "—", updatedAt: "2026-12-17 00:30", updatedBy: "System Seed"
      },
      {
        code: "KND-003", originRole: "Network Operations Analyst", originTrack: "Teknis", targetJob: "NET",
        kpi1: 3.10, kpi2: 3.20, kpiVerified: "Ya", internalTest: "Belum Tes",
        scores: [{mgr:3,up:3,peer:3},{mgr:3,up:3,peer:3},{mgr:3,up:3,peer:2},{mgr:3,up:3,peer:2}],
        notes: "Operasional harian jaringan transaksi stabil dan patuh prosedur ISO; perlu pendalaman analisis akar masalah (RCA) serta koordinasi lintas unit; belum mengikuti tes internal holding.",
        decision: "Belum Disahkan", decisionBy: "—", updatedAt: "2026-12-17 00:30", updatedBy: "System Seed"
      },
      {
        code: "KND-004", originRole: "Network Security Specialist", originTrack: "Teknis", targetJob: "NET",
        kpi1: 3.40, kpi2: 3.30, kpiVerified: "Ya", internalTest: "Lulus",
        scores: [{mgr:3,up:4,peer:3},{mgr:3,up:3,peer:4},{mgr:4,up:2,peer:2},{mgr:3,up:3,peer:3}],
        notes: "Terdapat perbedaan skor tajam pada N3 (Keputusan Kritis): manajer memberi skor 4 karena cepat merespons insiden, sedangkan atasan +1 dan rekan memberi skor 2 karena dokumentasi eskalasi dinilai belum rapi.",
        decision: "Ditahan Kalibrasi", decisionBy: "Otomatis (Anomali N3)", updatedAt: "2026-12-17 00:30", updatedBy: "System Seed"
      },
      {
        code: "KND-005", originRole: "Supervisor Data Gateway", originTrack: "Teknis", targetJob: "SALES",
        kpi1: 3.60, kpi2: 3.70, kpiVerified: "Ya", internalTest: "Lulus",
        scores: [{mgr:2,up:2,peer:2},{mgr:3,up:2,peer:2},{mgr:4,up:4,peer:4},{mgr:4,up:3,peer:3}],
        notes: "Kinerja sangat tinggi di unit teknis data gateway; direncanakan promosi lintas bidang ke Sales sesuai pohon karier, namun belum berpengalaman negosiasi B2B dan relasi klien perbankan.",
        decision: "Belum Disahkan", decisionBy: "—", updatedAt: "2026-12-17 00:30", updatedBy: "System Seed"
      },
      {
        code: "KND-006", originRole: "Staf Administrasi Operasional", originTrack: "Administrasi", targetJob: "NET",
        kpi1: 2.40, kpi2: 2.50, kpiVerified: "Ya", internalTest: "Tidak Lulus",
        scores: [{mgr:2,up:1,peer:2},{mgr:2,up:2,peer:2},{mgr:2,up:2,peer:2},{mgr:3,up:2,peer:2}],
        notes: "Mampu membaca indikator peringatan merah pada sistem secara administratif, namun belum memiliki kompetensi teknis penanganan serangan siber dan belum lulus tes internal.",
        decision: "Belum Disahkan", decisionBy: "—", updatedAt: "2026-12-17 00:30", updatedBy: "System Seed"
      }
    ];
  }

  function getDefaultBandings() {
    return [
      {
        id: "KAL-2026-01",
        code: "KND-004",
        type: "Kalibrasi Otomatis (Selisih >= 2)",
        createdDate: "2026-12-17",
        slaDate: "2026-12-24",
        date: "2026-12-21",
        reason: "Selisih skor N3 (Keputusan Kritis) terpaut 2 tingkat: Manajer 4 vs Atasan +1 = 2 dan Rekan = 2. Dijadwalkan rapat penyamaan pendapat [FT-9].",
        pic: "Kepala SDM & Manajer Jaringan",
        status: "Menunggu Rapat",
        outcome: "—",
        minutes: "—",
        approver: "—",
        resolvedDate: "—"
      }
    ];
  }

  function getDefaultAuditLog() {
    return [
      { ts: "2026-12-17 00:30:02", role: "Tim HR", action: "SAVE_AI_DRAFT", code: "KND-001", summary: "Contoh draf AI-2026-01 diverifikasi 5/5 ceklis manusia dan diarsipkan.", source: "System Seed" },
      { ts: "2026-12-17 00:30:01", role: "System", action: "AUTO_CALIBRATION", code: "KND-004", summary: "Tiket KAL-2026-01 dibuat otomatis karena selisih skor N3 = 2 tingkat (>= 2).", source: "System Seed" },
      { ts: "2026-12-17 00:30:00", role: "System", action: "INIT_SEED", code: "KND-001..006", summary: "Inisialisasi 6 data kandidat simulasi anonim (input kompetensi bulat 1–4, KPI desimal 1,00–4,00).", source: "System Seed" }
    ];
  }

  // ===== HELPERS =====
  function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
  function fmtID(n) {
    if (n === "" || n === null || n === undefined || Number.isNaN(Number(n))) return "—";
    return Number(n).toFixed(2).replace(".", ",");
  }
  function fmtInt(n) {
    if (n === "" || n === null || n === undefined || Number.isNaN(Number(n))) return "—";
    return String(Math.round(Number(n)));
  }
  function parseDec(val) {
    var s = String(val == null ? "" : val).trim().replace(",", ".");
    if (s === "") return "";
    var n = Number(s);
    return Number.isNaN(n) ? NaN : n;
  }
  function isEmpty(v) { return v === "" || v === null || v === undefined; }
  function isValidKPI(v) { return !isEmpty(v) && !Number.isNaN(Number(v)) && Number(v) >= 1 && Number(v) <= 4; }
  function isValidIntScore(v) { return !isEmpty(v) && !Number.isNaN(Number(v)) && Number(v) >= 1 && Number(v) <= 4 && Number.isInteger(Number(v)); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function addWorkdays(isoDate, days) {
    var parts = (isoDate || "").split("-");
    var d = parts.length === 3 ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])) : new Date();
    var added = 0;
    while (added < days) {
      d.setDate(d.getDate() + 1);
      var wd = d.getDay();
      if (wd !== 0 && wd !== 6) added++;
    }
    var y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), dd = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + dd;
  }

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function nowStamp() {
    var d = new Date();
    return todayISO() + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + ":" + String(d.getSeconds()).padStart(2, "0");
  }

  // ===== DETERMINISTIC EVALUATOR (100% MATCH WITH GOOGLE SHEETS) =====
  function evaluateCandidate(c, overrides) {
    var job = JOBS[c.targetJob] || JOBS.NET;
    var isCross = c.originTrack !== job.track;
    var missing = [];
    var outOfRange = [];

    if (!c.code || !String(c.code).trim()) missing.push("Kode Kandidat");
    if (isEmpty(c.kpi1)) missing.push("KPI Semester 1");
    else if (!isValidKPI(c.kpi1)) outOfRange.push("KPI Semester 1 (harus 1,00–4,00)");

    if (isEmpty(c.kpi2)) missing.push("KPI Semester 2");
    else if (!isValidKPI(c.kpi2)) outOfRange.push("KPI Semester 2 (harus 1,00–4,00)");

    if (c.kpiVerified !== "Ya") missing.push("Verifikasi KPI HR");
    if (!c.internalTest) missing.push("Tes Internal");

    var comps = job.competencies.map(function (comp, i) {
      var s = (c.scores && c.scores[i]) ? c.scores[i] : {};
      var ov = overrides && overrides[i] !== undefined ? Number(overrides[i]) : null;
      var okM = isValidKPI(s.mgr), okU = isValidKPI(s.up), okP = isValidKPI(s.peer);
      if (isEmpty(s.mgr)) missing.push(comp.code + " (Manajer)");
      else if (!okM) outOfRange.push(comp.code + " Manajer (1–4)");
      if (isEmpty(s.up)) missing.push(comp.code + " (Atasan +1)");
      else if (!okU) outOfRange.push(comp.code + " Atasan +1 (1–4)");
      if (isEmpty(s.peer)) missing.push(comp.code + " (Rekan)");
      else if (!okP) outOfRange.push(comp.code + " Rekan (1–4)");

      if (ov !== null) {
        var aggOv = round2(ov);
        var gapOv = aggOv < comp.target ? round2(aggOv - comp.target) : 0;
        return Object.assign({}, comp, {
          mgr: okM ? Number(s.mgr) : null,
          up: okU ? Number(s.up) : null,
          peer: okP ? Number(s.peer) : null,
          aggRaw: aggOv, agg: aggOv, spread: 0, gap: gapOv, anom: false, simulated: true
        });
      }
      if (okM && okU && okP) {
        var m = Number(s.mgr), u = Number(s.up), p = Number(s.peer);
        var aggRaw = RATER_WEIGHTS.mgr * m + RATER_WEIGHTS.up * u + RATER_WEIGHTS.peer * p;
        var agg = round2(aggRaw);
        var spread = round2(Math.max(m, u, p) - Math.min(m, u, p));
        var gap = agg < comp.target ? round2(agg - comp.target) : 0;
        return Object.assign({}, comp, {
          mgr: m, up: u, peer: p, aggRaw: aggRaw, agg: agg,
          spread: spread, gap: gap, anom: spread >= SPREAD_ANOMALY_THRESHOLD, simulated: false
        });
      }
      return Object.assign({}, comp, {
        mgr: okM ? Number(s.mgr) : null,
        up: okU ? Number(s.up) : null,
        peer: okP ? Number(s.peer) : null,
        aggRaw: null, agg: null, spread: null, gap: null, anom: false, simulated: false
      });
    });

    var invalidCount = missing.length + outOfRange.length;
    var calAlerts = comps.filter(function (r) { return r.anom; });
    var allOk = comps.every(function (r) { return r.agg !== null; });
    var x = (isValidKPI(c.kpi1) && isValidKPI(c.kpi2)) ? round2(0.5 * Number(c.kpi1) + 0.5 * Number(c.kpi2)) : null;
    var y = allOk ? round2(comps.reduce(function (acc, r) { return acc + r.weight * r.agg; }, 0)) : null;
    var perfBand = x === null ? null : (x >= 3.25 ? "Tinggi" : (x >= 2.50 ? "Sedang" : "Rendah"));
    var potBand = y === null ? null : (y >= 3.25 ? "Tinggi" : (y >= 2.50 ? "Sedang" : "Rendah"));
    var box = (perfBand && potBand) ? NINE_BOX.find(function (b) { return b.key === perfBand + "-" + potBand; }) : null;
    var gate = comps[0];
    var gateFailed = gate.agg !== null && gate.agg < gate.target;
    var crossBlocked = isCross && gateFailed;
    var minComp = allOk ? Math.min.apply(null, comps.map(function (r) { return r.agg; })) : null;
    var gaps = comps.filter(function (r) { return r.gap !== null && r.gap < 0; });
    var maxSpread = comps.reduce(function (mx, r) { return (r.spread !== null && r.spread > mx) ? r.spread : mx; }, 0);

    var statusCode, statusLabel, statusEn, tone, group, summary, ctaLabel, ctaHref;
    if (invalidCount > 0) {
      statusCode = "HOLD_INCOMPLETE"; statusLabel = "Data Belum Lengkap"; statusEn = "Tertahan Validasi";
      tone = "err"; group = "HOLD";
      var issues = outOfRange.concat(missing);
      summary = (outOfRange.length ? "Ada nilai di luar rentang: " : "Kolom wajib belum lengkap: ") + issues.slice(0, 3).join(", ") + (issues.length > 3 ? " (+" + (issues.length - 3) + " lagi)" : "") + ".";
      ctaLabel = "Lengkapi Penilaian"; ctaHref = "penilaian.html?code=" + encodeURIComponent(c.code);
    } else if (calAlerts.length > 0) {
      statusCode = "HOLD_CALIBRATION"; statusLabel = "Perlu Kalibrasi"; statusEn = "Tertahan Anomali";
      tone = "err"; group = "HOLD";
      summary = "Selisih skor " + calAlerts[0].code + " terpaut " + fmtInt(calAlerts[0].spread) + " tingkat (batas wajar <= 1 tingkat). Wajib rapat penyamaan pendapat [FT-9].";
      ctaLabel = "Buka Kalibrasi"; ctaHref = "kalibrasi.html";
    } else if (crossBlocked) {
      if (x >= 2.75 && y >= 2.75 && c.internalTest !== "Tidak Lulus") {
        statusCode = "GATE_BLOCKED"; statusLabel = "Perlu Mentoring"; statusEn = "Tertahan Gerbang";
        tone = "warn"; group = "DEV";
        summary = "Promosi pindah bidang tertahan gerbang wajib: " + gate.code + " (" + fmtID(gate.agg) + ") belum mencapai 3,00. Wajib mentoring & diklat terarah [FT-7].";
        ctaLabel = "Susun Draf Mentoring AI"; ctaHref = "mentoring-ai.html?code=" + encodeURIComponent(c.code);
      } else {
        statusCode = "NOT_READY"; statusLabel = "Belum Siap"; statusEn = "Pembinaan Dasar";
        tone = "muted"; group = "LOW";
        summary = "Belum memenuhi standar minimal jabatan target (" + gate.code + " = " + fmtID(gate.agg) + (c.internalTest === "Tidak Lulus" ? ", dan Tidak Lulus Tes Internal [FT-8]" : "") + ").";
        ctaLabel = "Lihat Rubrik"; ctaHref = "rubrik.html";
      }
    } else if (x >= 3.25 && y >= 3.25 && !gateFailed && minComp >= 2.75 && c.kpiVerified === "Ya" && c.internalTest === "Lulus") {
      statusCode = "READY_NOW"; statusLabel = "Siap Promosi"; statusEn = "Suksesor Utama";
      tone = "ok"; group = "READY";
      summary = gaps.length > 0
        ? "Memenuhi syarat suksesor utama. Disarankan mentoring ringan pra-promosi [FT-7] pada " + gaps.map(function (g) { return g.code + " (" + fmtID(g.gap) + ")"; }).join(", ") + "."
        : "Memenuhi seluruh syarat suksesor utama tanpa celah kompetensi (0 gap).";
      ctaLabel = "Susun Draf Mentoring AI"; ctaHref = "mentoring-ai.html?code=" + encodeURIComponent(c.code);
    } else if (x >= 2.75 && y >= 2.75 && c.internalTest !== "Tidak Lulus") {
      statusCode = "READY_6_12"; statusLabel = "Siap 6-12 Bln"; statusEn = "Kader Berkembang";
      tone = "info"; group = "DEV";
      var reasons = [];
      if (gaps.length) reasons.push("penutupan gap " + gaps.map(function (g) { return g.code; }).join(", "));
      if (c.internalTest === "Belum Tes") reasons.push("penjadwalan tes internal holding [FT-8]");
      if (gateFailed) reasons.push("penguatan gerbang " + gate.code + " >= 3,00");
      summary = "Kandidat pengembangan 6–12 bulan; fokus pada " + (reasons.length ? reasons.join(" dan ") : "penguatan kompetensi inti") + " [FT-7].";
      ctaLabel = "Susun Draf Mentoring AI"; ctaHref = "mentoring-ai.html?code=" + encodeURIComponent(c.code);
    } else {
      statusCode = "NOT_READY"; statusLabel = "Belum Siap"; statusEn = "Pembinaan Dasar";
      tone = "muted"; group = "LOW";
      summary = c.internalTest === "Tidak Lulus"
        ? "Tidak lulus tes internal holding [FT-8]; wajib pembinaan dasar dan mengulang tes internal."
        : "Belum memenuhi ambang minimal Kinerja (X) atau Potensi (Y) >= 2,75.";
      ctaLabel = "Lihat Rubrik"; ctaHref = "rubrik.html";
    }

    // Transparent Readiness % formula (identical to Google Sheet '02_Penilaian'!AG)
    var rawPct = (x !== null && y !== null) ? Math.round(((x + y) / 8) * 100) : 0;
    var readyPct = 0;
    var capNote = "Tanpa batas atas (nilai penuh)";
    if (x === null || y === null || statusCode === "HOLD_INCOMPLETE") {
      readyPct = 0; capNote = "Ditahan 0% karena data wajib belum lengkap";
    } else if (statusCode === "HOLD_CALIBRATION") {
      readyPct = Math.min(rawPct, 60); capNote = "Dibatasi maks. 60% selama menunggu rapat kalibrasi";
    } else if (statusCode === "GATE_BLOCKED") {
      readyPct = Math.min(rawPct, 70); capNote = "Dibatasi maks. 70% karena gerbang pindah bidang < 3,00";
    } else if (c.internalTest === "Belum Tes") {
      readyPct = Math.min(rawPct, 75); capNote = "Dibatasi maks. 75% karena belum mengikuti tes internal";
    } else if (c.internalTest === "Tidak Lulus") {
      readyPct = Math.min(rawPct, 55); capNote = "Dibatasi maks. 55% karena tidak lulus tes internal";
    } else {
      readyPct = rawPct;
    }

    var numPart = String(c.code || "").replace(/\D/g, "").replace(/^0+/, "");
    return {
      c: c, job: job, isCross: isCross, missing: missing, outOfRange: outOfRange, invalidCount: invalidCount,
      comps: comps, calAlerts: calAlerts, maxSpread: maxSpread, x: x, y: y,
      perfBand: perfBand, potBand: potBand, box: box, gate: gate, gateFailed: gateFailed,
      crossBlocked: crossBlocked, gaps: gaps, rawPct: rawPct, readyPct: readyPct, capNote: capNote,
      statusCode: statusCode, statusLabel: statusLabel, statusEn: statusEn,
      tone: tone, group: group, summary: summary, ctaLabel: ctaLabel, ctaHref: ctaHref,
      ini: "K" + (numPart || "?")
    };
  }

  // ===== UPGRADED, DETAILED AI PROMPT (READY FOR CORPORATE CHATGPT / GEMINI) =====
  function buildDetailedPrompt(ev) {
    var compLines = ev.comps.map(function (r) {
      var detail3 = r.agg !== null
        ? "Mgr=" + fmtInt(r.mgr) + ", Atasan+1=" + fmtInt(r.up) + ", Rekan=" + fmtInt(r.peer) + " | Selisih=" + fmtInt(r.spread) + (r.anom ? " [ANOMALI >=2!]" : " [Wajar]")
        : "Belum lengkap";
      var gateTxt = r.gate ? " | GERBANG WAJIB (>=3,00): " + (r.agg !== null && r.agg >= 3 ? "LOLOS" : "BELUM LOLOS") : "";
      var gapTxt = r.gap !== null && r.gap < 0 ? " | GAP: " + fmtID(r.gap) : " | GAP: 0,00";
      return "  - " + r.code + " — " + r.full + " (Bobot " + Math.round(r.weight * 100) + "%): Skor=" + fmtID(r.agg) + " (" + detail3 + ")" + gapTxt + gateTxt;
    }).join("\n");

    var duration = ev.crossBlocked ? "8 minggu (program intensif lintas bidang)" : (ev.gaps.length >= 2 ? (ev.gaps.length === 2 ? "6 minggu" : "8 minggu") : "4 minggu");

    return [
      "=== PROMPT TERSTANDAR SiPeTa-X — ASISTEN DOKUMENTASI SDM (NON-KEPUTUSAN) ===",
      "",
      "[1. PERAN & KONTEKS]",
      "Anda bertindak sebagai Asisten Dokumentasi & Pembelajaran SDM (L&D) untuk PT X (Persero) —",
      "perusahaan layanan jaringan & transaksi data BUMN yang menerapkan standar ISO dan audit SDM tahunan.",
      "Seluruh data di bawah adalah DATA ANONIM BERKODE (tanpa nama pribadi, NIK, atau gaji).",
      "",
      "[2. PROFIL KANDIDAT ANONIM]",
      "- Kode Kandidat   : " + ev.c.code,
      "- Peran Saat Ini  : " + ev.c.originRole + " (Rumpun: " + ev.c.originTrack + ")",
      "- Jabatan Target  : " + ev.job.title + " (" + ev.job.unit + ")",
      "- Jalur Mobilitas : " + (ev.isCross ? "LINTAS BIDANG (Pindah Rumpun: " + ev.c.originTrack + " -> " + ev.job.track + ")" : "SATU RUMPUN (" + ev.job.track + ")"),
      "- Verifikasi KPI  : " + ev.c.kpiVerified + " | Tes Internal Holding: " + ev.c.internalTest,
      "",
      "[3. HASIL PERHITUNGAN MESIN NON-AI (FINAL & TIDAK BOLEH DIUBAH)]",
      "- KPI Semester 1 & 2       : " + fmtID(ev.c.kpi1) + " & " + fmtID(ev.c.kpi2) + " -> Skor Kinerja (X) = " + fmtID(ev.x) + " (" + (ev.perfBand || "Tertunda") + ")",
      "- Skor Potensi & Kesiapan  : Y = " + fmtID(ev.y) + " (" + (ev.potBand || "Tertunda") + ")",
      "- Posisi Matriks 9-Box     : " + (ev.box ? "Kotak " + ev.box.num + " — " + ev.box.name : "Tertunda"),
      "- Status Kesiapan Sistem   : " + ev.statusLabel + " (" + ev.statusEn + ") | Indeks Kesiapan = " + ev.readyPct + "%",
      "- Keterangan Batas Persen  : " + ev.capNote,
      "- Status Gerbang Lintas    : " + (ev.crossBlocked ? "TERTAHAN (" + ev.gate.code + " < 3,00)" : (ev.gateFailed ? ev.gate.code + " < 3,00 (satu rumpun)" : "Memenuhi (" + ev.gate.code + " >= 3,00)")),
      "- Anomali Antarpenilai     : " + (ev.calAlerts.length ? ev.calAlerts.map(function (a) { return a.code + " (selisih " + fmtInt(a.spread) + " tingkat)"; }).join(", ") : "0 anomali (selisih maks <= 1 tingkat)"),
      "",
      "[4. RINCIAN KOMPETENSI (INPUT BULAT 1–4; BOBOT MGR 45% / AT+1 35% / RKN 20%)]",
      compLines,
      "",
      "[5. CATATAN BUKTI KERJA PENILAI (DISAMARKAN)]",
      "\"" + (ev.c.notes || "Tidak ada catatan tambahan.") + "\"",
      "",
      "[6. TUGAS WAJIB (4 BAGIAN BERURUTAN)]",
      "1) Ringkasan Bukti Terstruktur: Petakan bukti dari Bagian [5] ke kode kompetensi terkait (pisahkan kekuatan vs area pengembangan). JANGAN menambah fakta di luar teks masukan.",
      "2) Pemeriksaan Konsistensi Teks vs Skor: Analisis apakah isi catatan selaras dengan skor numerik. Soroti secara khusus bila ada anomali selisih >= 2 tingkat, kegagalan gerbang lintas bidang (<3,00), atau status Tes Internal.",
      "3) Draf Rencana Mentoring & Diklat (IDP) selama " + duration + ": Susun jadwal per blok minggu (Minggu 1–2, 3–4, dst.) dengan kolom: Topik | Metode (mentoring/shadowing/diklat/roleplay) | Peran Mentor (tanpa nama orang) | Indikator Keberhasilan Terukur.",
      "4) Rekomendasi Langkah Manusia & Batas Keputusan: Sebutkan titik keputusan yang wajib ditindaklanjuti oleh HR, Manajer Unit, dan kandidat (termasuk rapat kalibrasi jika ada anomali).",
      "",
      "[7. GAYA BAHASA & LARANGAN KETAT (KEBIJAKAN FT-10)]",
      "- Gunakan bahasa Indonesia baku, objektif, dan berorientasi perilaku (bebas bias gender, usia, senioritas).",
      "- DILARANG mengubah angka skor X/Y, kotak 9-Box, atau status kesiapan dari mesin non-AI.",
      "- DILARANG mengambil/menetapkan keputusan promosi, mutasi, penolakan, atau sanksi.",
      "- DILARANG mengarang bukti kerja, sertifikasi, atau nama pihak ketiga/klien bank yang tidak ada di input.",
      "- Cantumkan label \"DRAF BELUM DIVERIFIKASI MANUSIA\" pada baris pertama dan terakhir."
    ].join("\n");
  }

  // ===== UPGRADED, DETAILED SIMULATED AI OUTPUT (DYNAMIC, 4 SECTIONS) =====
  function buildDetailedSimAI(ev) {
    var strengths = ev.comps.filter(function (r) { return r.agg !== null && r.agg >= 3.25; });
    var meets = ev.comps.filter(function (r) { return r.agg !== null && r.agg >= 3.0 && r.agg < 3.25; });
    var sortedGaps = ev.gaps.slice().sort(function (a, b) {
      if (a.gate && !b.gate) return -1;
      if (!a.gate && b.gate) return 1;
      return a.gap - b.gap;
    });

    var sec1 = [];
    sec1.push("   a) Catatan Sumber (Disamarkan): \"" + (ev.c.notes || "Tidak ada catatan.") + "\"");
    if (ev.x !== null) {
      sec1.push("   b) Kinerja Historis (KPI): X = " + fmtID(ev.x) + " (S1: " + fmtID(ev.c.kpi1) + ", S2: " + fmtID(ev.c.kpi2) + "; " + ev.job.kpiLabel + ").");
    }
    if (strengths.length) {
      sec1.push("   c) Kekuatan Utama (>= 3,25): " + strengths.map(function (r) {
        return r.code + " " + r.short + " (" + fmtID(r.agg) + (r.gate ? ", Gerbang Lolos" : "") + ")";
      }).join("; ") + ".");
    } else if (meets.length) {
      sec1.push("   c) Memenuhi Standar (3,00–3,24): " + meets.map(function (r) {
        return r.code + " " + r.short + " (" + fmtID(r.agg) + ")";
      }).join("; ") + ".");
    } else {
      sec1.push("   c) Kekuatan Utama: Belum ada kompetensi yang mencapai target standar >= 3,00; fokus pada penguatan fondasi.");
    }
    if (sortedGaps.length) {
      sec1.push("   d) Area Pengembangan (< 3,00): " + sortedGaps.map(function (r) {
        return r.code + " " + r.short + " (" + fmtID(r.agg) + ", gap " + fmtID(r.gap) + (r.gate ? " — GERBANG WAJIB" : "") + ")";
      }).join("; ") + ".");
    } else {
      sec1.push("   d) Area Pengembangan: Tidak ada gap negatif (seluruh kompetensi >= 3,00).");
    }

    var sec2 = [];
    if (ev.invalidCount > 0) {
      sec2.push("   • PERINGATAN KELENGKAPAN: Terdapat " + ev.invalidCount + " isian tidak lengkap/tidak valid (" + ev.outOfRange.concat(ev.missing).join(", ") + "). Lengkapi terlebih dahulu sebelum mengesahkan draf.");
    }
    if (ev.calAlerts.length) {
      ev.calAlerts.forEach(function (a) {
        sec2.push("   • INKONSISTENSI / ANOMALI PENILAI: Pada " + a.code + " (" + a.short + "), skor terpaut " + fmtInt(a.spread) + " tingkat (Manajer=" + fmtInt(a.mgr) + ", Atasan+1=" + fmtInt(a.up) + ", Rekan=" + fmtInt(a.peer) + "). Rencana pengembangan pada " + a.code + " bersifat SEMENTARA sampai hasil rapat kalibrasi [FT-9] disepakati.");
      });
    } else {
      sec2.push("   • Konsistensi Antarpenilai: SELARAS (selisih maksimum " + fmtInt(ev.maxSpread) + " tingkat, dalam batas wajar <= 1 tingkat).");
    }
    if (ev.crossBlocked) {
      sec2.push("   • Gerbang Lintas Bidang: TERTAHAN. Meskipun X = " + fmtID(ev.x) + " (" + ev.perfBand + "), " + ev.gate.code + " = " + fmtID(ev.gate.agg) + " (< 3,00). Hal ini selaras dengan risiko salah penempatan jabatan kritis [FT-3]; kandidat perlu menutup gap gerbang sebelum promosi.");
    } else if (ev.isCross && !ev.gateFailed) {
      sec2.push("   • Gerbang Lintas Bidang: LOLOS (" + ev.gate.code + " = " + fmtID(ev.gate.agg) + " >= 3,00).");
    }
    if (ev.c.internalTest !== "Lulus") {
      sec2.push("   • Status Tes Internal [FT-8]: " + ev.c.internalTest + " — menjadi syarat wajib sebelum penetapan promosi final.");
    } else {
      sec2.push("   • Status Tes Internal [FT-8]: Lulus.");
    }

    var sec3 = [];
    var planWeeksLabel = ev.crossBlocked ? "8 minggu" : (sortedGaps.length >= 2 ? (sortedGaps.length === 2 ? "6 minggu" : "8 minggu") : "4 minggu");
    if (sortedGaps.length === 0) {
      sec3.push("   • Minggu 1–2 | Topik: Pengayaan peran & kesiapan serah terima jabatan target | Metode: Shadowing & briefing strategis (2 sesi x 60 mnt) | Mentor: " + ev.job.competencies[0].mentorRole + " | Indikator: Peta risiko 90 hari pertama tersusun.");
      sec3.push("   • Minggu 3–4 | Topik: Mentoring lintas unit & kesiapan menjadi mentor junior | Metode: Peer-coaching & rapat koordinasi lintas fungsi | Mentor: " + ev.job.competencies[3].mentorRole + " | Indikator: Umpan balik tertulis dari minimal 1 unit mitra.");
    } else if (sortedGaps.length === 1 && !sortedGaps[0].gate && !ev.crossBlocked) {
      // 1 gap non-gerbang (mis. KND-001 pada N4): tepat 4 minggu dalam 2 blok (Minggu 1–2 & Minggu 3–4) selaras ilustrasi Laporan Final
      var g1 = sortedGaps[0];
      sec3.push("   • Minggu 1–2 [PRIORITAS 1 — " + g1.code + ", gap " + fmtID(g1.gap) + "]");
      sec3.push("     - Topik & Metode : " + g1.mentoring + " — penguatan protokol & shadowing (2 sesi x 60 mnt).");
      sec3.push("     - Peran Mentor   : " + g1.mentorRole + " (nama ditetapkan manual oleh HR/Manajer).");
      sec3.push("     - Fokus Tahap 1  : Pemetaan alur kerja & studi kasus lapangan terkait " + g1.short + ".");
      sec3.push("   • Minggu 3–4 [PRAKTIK TERAPAN & EVALUASI ULANG — " + g1.code + "]");
      sec3.push("     - Topik & Metode : Simulasi krisis/roleplay lintas unit & penilaian ulang kompetensi " + g1.code + ".");
      sec3.push("     - Peran Mentor   : " + g1.mentorRole + " bersama PIC unit mitra.");
      sec3.push("     - Indikator Lulus: " + g1.kpiSuccess);
    } else if (ev.crossBlocked) {
      // Program intensif lintas bidang: tepat 8 minggu (Minggu 1–8)
      if (sortedGaps.length === 1) {
        var gg = sortedGaps[0];
        sec3.push("   • Minggu 1–4 [PRIORITAS 1 (GERBANG) — " + gg.code + ", gap " + fmtID(gg.gap) + "]");
        sec3.push("     - Topik & Metode : " + gg.mentoring + " (4 sesi x 90 mnt + shadowing intensif).");
        sec3.push("     - Peran Mentor   : " + gg.mentorRole + " (nama ditetapkan manual oleh HR/Manajer).");
        sec3.push("     - Fokus Tahap 1  : Penguasaan fondasi standar gerbang " + gg.short + ".");
        sec3.push("   • Minggu 5–6 [PRAKTIK TERBIMBING — " + gg.code + "]");
        sec3.push("     - Topik & Metode : Penugasan studi kasus operasional & diklat terarah [FT-7].");
        sec3.push("     - Peran Mentor   : " + gg.mentorRole + ".");
        sec3.push("   • Minggu 7–8 [SIMULASI PENUH & UJI GERBANG — " + gg.code + "]");
        sec3.push("     - Topik & Metode : Simulasi komprehensif & asesmen ulang gerbang " + gg.code + " >= 3,00.");
        sec3.push("     - Indikator Lulus: " + gg.kpiSuccess);
      } else if (sortedGaps.length === 2) {
        var ga = sortedGaps[0], gb = sortedGaps[1];
        sec3.push("   • Minggu 1–4 [PRIORITAS 1 (GERBANG) — " + ga.code + ", gap " + fmtID(ga.gap) + "]");
        sec3.push("     - Topik & Metode : " + ga.mentoring + " (4 sesi x 90 mnt + praktik/diklat [FT-7]).");
        sec3.push("     - Peran Mentor   : " + ga.mentorRole + " (nama ditetapkan manual oleh HR/Manajer).");
        sec3.push("     - Indikator Lulus: " + ga.kpiSuccess);
        sec3.push("   • Minggu 5–6 [PRIORITAS 2 — " + gb.code + ", gap " + fmtID(gb.gap) + "]");
        sec3.push("     - Topik & Metode : " + gb.mentoring + " (2 sesi x 60 mnt + studi kasus).");
        sec3.push("     - Peran Mentor   : " + gb.mentorRole + ".");
        sec3.push("     - Indikator Lulus: " + gb.kpiSuccess);
        sec3.push("   • Minggu 7–8 [INTEGRASI LINTAS BIDANG & EVALUASI GERBANG — " + ga.code + ", " + gb.code + "]");
        sec3.push("     - Topik & Metode : Roleplay terpadu kasus klien/operasi & penilaian ulang gerbang " + ga.code + " >= 3,00.");
        sec3.push("     - Peran Mentor   : " + ev.job.pic + ".");
        sec3.push("     - Indikator Lulus: Seluruh skor ulang >= 3,00 (khususnya gerbang " + ga.code + ") sebelum pengajuan ulang pemetaan.");
      } else {
        // 3–4 gap lintas bidang: dibagi rata menjadi tepat 8 minggu (4 blok x 2 minggu)
        var weekC = 1;
        sortedGaps.slice(0, 4).forEach(function (g, idx) {
          var span = (sortedGaps.length === 3 && idx === 0) ? 4 : 2;
          var wS = weekC, wE = weekC + span - 1;
          weekC = wE + 1;
          var prio = g.gate ? "PRIORITAS 1 (GERBANG)" : "PRIORITAS " + (idx + 1);
          sec3.push("   • Minggu " + wS + "–" + wE + " [" + prio + " — " + g.code + ", gap " + fmtID(g.gap) + "]");
          sec3.push("     - Topik & Metode : " + g.mentoring + " (" + (span === 4 ? "4 sesi x 90 mnt + diklat [FT-7]" : "2 sesi x 60 mnt + studi kasus") + ").");
          sec3.push("     - Peran Mentor   : " + g.mentorRole + " (nama ditetapkan manual oleh HR/Manajer).");
          sec3.push("     - Indikator Lulus: " + g.kpiSuccess);
        });
      }
    } else {
      // Non-crossBlocked dengan >= 2 gap: 2 gap = 6 minggu (2+2+2), 3–4 gap = 8 minggu
      var weekCursor = 1;
      sortedGaps.forEach(function (g, idx) {
        var span = 2;
        var wStart = weekCursor;
        var wEnd = weekCursor + span - 1;
        weekCursor += span;
        var prio = g.gate ? "PRIORITAS 1 (GERBANG)" : "PRIORITAS " + (idx + 1);
        sec3.push("   • Minggu " + wStart + "–" + wEnd + " [" + prio + " — " + g.code + ", gap " + fmtID(g.gap) + "]");
        sec3.push("     - Topik & Metode : " + g.mentoring + " (2 sesi x 60 mnt + studi kasus [FT-7]).");
        sec3.push("     - Peran Mentor   : " + g.mentorRole + " (nama ditetapkan manual oleh HR/Manajer).");
        sec3.push("     - Indikator Lulus: " + g.kpiSuccess);
      });
      if (weekCursor <= 7) {
        sec3.push("   • Minggu " + weekCursor + "–" + (weekCursor + 1) + " [INTEGRASI & EVALUASI ULANG — " + sortedGaps.map(function (g) { return g.code; }).join(", ") + "]");
        sec3.push("     - Topik & Metode : Tinjauan studi kasus gabungan & penilaian ulang kompetensi di formulir Penilaian.");
        sec3.push("     - Peran Mentor   : " + ev.job.pic + ".");
        sec3.push("     - Indikator Lulus: Seluruh kompetensi target mencapai skor >= 3,00.");
      }
    }
    if (ev.c.internalTest === "Belum Tes") {
      sec3.push("   • Jadwal Tambahan [FT-8]: Daftarkan " + ev.c.code + " ke batch Tes Internal Holding berikutnya sebelum evaluasi akhir masa pembinaan.");
    } else if (ev.c.internalTest === "Tidak Lulus") {
      sec3.push("   • Jadwal Tambahan [FT-8]: Fokus pembinaan fondasi minimal 1 semester sebelum mempertimbangkan ulang Tes Internal Holding.");
    }

    var sec4 = [
      "   1. Operator HR/Manajer wajib memeriksa dan menyunting draf ini terhadap catatan wawancara asli (centang 5/5 ceklis).",
      ev.calAlerts.length
        ? "   2. WAJIB jadwalkan rapat kalibrasi penyamaan pendapat (" + ev.calAlerts.map(function (a) { return a.code; }).join(", ") + ") maksimal dalam 5 hari kerja."
        : "   2. Sampaikan ringkasan hasil & draf IDP kepada " + ev.c.code + " untuk disepakati (hak koreksi/banding: 5 hari kerja).",
      "   3. Keputusan akhir promosi/penempatan/pembinaan 100% berada di tangan " + ev.job.pic + " (bukan AI).",
      "   4. Setelah masa mentoring selesai, lakukan penilaian ulang kompetensi " + (sortedGaps.length ? sortedGaps.map(function (g) { return g.code; }).join(", ") : "berkala") + " di form Penilaian."
    ];

    return [
      "[DRAF SIMULASI — WAJIB DIVERIFIKASI & DAPAT DISUNTING MANUSIA]",
      "Kandidat: " + ev.c.code + " -> " + ev.job.title + " (" + (ev.isCross ? "Lintas Bidang" : "Satu Rumpun") + ")",
      "Posisi: " + (ev.box ? "Kotak " + ev.box.num + " · " + ev.box.name : "Tertunda") + " | Status: " + ev.statusLabel + " (" + ev.readyPct + "%)",
      "",
      "1. RINGKASAN BUKTI TERSTRUKTUR",
      sec1.join("\n"),
      "",
      "2. PEMERIKSAAN KONSISTENSI TEKS VS SKOR",
      sec2.join("\n"),
      "",
      "3. DRAF RENCANA MENTORING & DIKLAT (IDP — " + planWeeksLabel.toUpperCase() + ", [FT-7])",
      sec3.join("\n"),
      "",
      "4. REKOMENDASI LANGKAH MANUSIA & BATAS KEPUTUSAN",
      sec4.join("\n"),
      "",
      "[AKHIR DRAF — BUKAN KEPUTUSAN PROMOSI • KEBIJAKAN FT-10]"
    ].join("\n");
  }

  function getDefaultDrafts() {
    var k1 = getDefaultCandidates()[0];
    var ev = evaluateCandidate(k1);
    return [
      {
        id: "AI-2026-01",
        code: "KND-001",
        jobTitle: ev.job.title,
        checks: "5/5",
        status: "Terverifikasi Manusia",
        text: buildDetailedSimAI(ev).replace("[DRAF SIMULASI — WAJIB DIVERIFIKASI & DAPAT DISUNTING MANUSIA]", "[DRAF TERVERIFIKASI MANUSIA — AI-2026-01]"),
        by: "Tim HR (Contoh)",
        time: "2026-12-17 00:30"
      }
    ];
  }

  global.SIPETAX_ENGINE = {
    SCALE_DESC: SCALE_DESC,
    RATER_WEIGHTS: RATER_WEIGHTS,
    SPREAD_ANOMALY_THRESHOLD: SPREAD_ANOMALY_THRESHOLD,
    JOBS: JOBS,
    NINE_BOX: NINE_BOX,
    AI_CHECKS: AI_CHECKS,
    ROLES: ROLES,
    getDefaultCandidates: getDefaultCandidates,
    getDefaultBandings: getDefaultBandings,
    getDefaultDrafts: getDefaultDrafts,
    getDefaultAuditLog: getDefaultAuditLog,
    round2: round2,
    fmtID: fmtID,
    fmtInt: fmtInt,
    parseDec: parseDec,
    isEmpty: isEmpty,
    isValidKPI: isValidKPI,
    isValidIntScore: isValidIntScore,
    esc: esc,
    addWorkdays: addWorkdays,
    todayISO: todayISO,
    nowStamp: nowStamp,
    evaluateCandidate: evaluateCandidate,
    buildDetailedPrompt: buildDetailedPrompt,
    buildDetailedSimAI: buildDetailedSimAI
  };
})(window);
