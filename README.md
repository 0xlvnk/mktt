# SiPeTa-X — Sistem Pemetaan Talenta & Kesiapan Suksesor

Prototipe aplikasi web **Multi-Page Application (MPA)** berbasis aturan (**100% non-AI** untuk perhitungan skor, matriks 9-Box, dan gerbang mobilitas) untuk objek kajian tersamarkan **PT X (Persero)** — Tugas UAS Mata Kuliah *Manajemen Karir dan Talenta* (Politeknik Ketenagakerjaan).

> **Catatan Privasi:** Seluruh data kandidat (`KND-001` s.d. `KND-006`) adalah **data simulasi berlabel dan anonim**. Tidak ada nama asli karyawan, NIK, gaji, maupun identitas asli perusahaan di dalam repositori ini.

## Arsitektur 3 Lapis
1. **Lapis 1 — Fondasi (Pedoman *Talent Mapping*):** Kompetensi, bobot, indikator perilaku (BARS 1–4), rubrik skor 1–4, aturan kalibrasi antarmanajer, dan jalur banding SLA 5 hari kerja (`rubrik.html`, `kalibrasi.html`).
2. **Lapis 2 — Mesin Hitung Non-AI:** Validasi kelengkapan & anomali, *Readiness Scorer* deterministik, peta 9-Box, diagram *Pohon Karier & Gerbang Mobilitas*, daftar suksesor, serta dasbor audit & arsip (`penilaian.html`, `index.html`, `audit.html`).
3. **Lapis 3 — Asisten AI Terbatas (Non-Keputusan):** Prompt anonim terstandar untuk merangkum catatan penilaian, memeriksa konsistensi teks vs skor, dan menyusun draf rencana mentoring/diklat dengan ceklis verifikasi manusia `5/5` (`mentoring-ai.html`).

## Struktur Folder
```text
.
├── index.html          # Peta 9-Box, Pohon Karier, Daftar & What-If Drawer
├── penilaian.html      # Form input KPI (desimal) & kompetensi 3 penilai (bulat 1–4)
├── rubrik.html         # Skala 1–4, bobot, BARS 1–4 per kompetensi, rumus & padanan status
├── mentoring-ai.html   # Prompt anonim 7 bagian, pratinjau draf & ceklis 5/5 manusia
├── kalibrasi.html      # Antrean kalibrasi/banding (SLA 5 HK) & Berita Acara
├── audit.html          # Dasbor KPI, grafik distribusi, keputusan final, arsip & Log Audit
├── vercel.json         # Konfigurasi routing statis Vercel
└── assets/
    ├── app.js          # Shell navigasi, RBAC, localStorage, sync Google Sheets & CSV
    ├── config.js       # URL Google Apps Script (/exec) & tautan Google Sheet
    ├── engine.js       # Mesin hitung non-AI, data simulasi & generator prompt AI
    ├── favicon.svg     # Ikon tab browser
    └── style.css       # Sistem desain & tata letak responsif
```

## Menjalankan & Deploy
- **Lokal (Offline):** Klik dua kali `index.html` di browser (berjalan otomatis dalam *Mode Lokal* menggunakan `localStorage`).
- **Vercel:** Hubungkan repositori ini ke Vercel dengan **Framework Preset: `Other`** (tanpa *build command*, *Output Directory* kosong / `.`).
- **Sinkronisasi Google Sheets (Opsional):** Deploy script Google Apps Script sebagai *Web app* (`Execute as: Me`, `Who has access: Anyone`), lalu tempel URL `/exec` ke `assets/config.js` pada `APPS_SCRIPT_URL`.
