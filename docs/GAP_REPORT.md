# GAP Report — E-Modul PBL Distraction-Aware (IPA SMP, Zat Aditif & Adiktif)

Tanggal audit: 2026-12-22  
Audit oleh: agent (berdasarkan baca kode/skema/struktur repo). **Tidak ada perubahan kode fungsional pada tahap audit ini.**

## Sumber kebenaran yang diperiksa
- `docs/LKPD.md` — **TIDAK DITEMUKAN** di repo.
- `docs/PRD*` — **TIDAK DITEMUKAN** sebagai `docs/PRD`.
- Ditemukan file PDF: `public/uploads/materials/1797866370460-520f4d84-PRD_E-Learning_Guru__Referensi_emodul-ipa_.pdf` (tidak dibaca penuh otomatis; audit kebutuhan mengacu pada daftar kebutuhan yang diberikan pada instruksi + bukti kode).
- Kode diperiksa: `src/app/**`, `src/components/**`, `src/lib/**`, `src/server/**`, `prisma/schema.prisma`, `package.json`.

## Ringkasan
| Status | Jumlah |
|---|---:|
| Selesai | 0 |
| Parsial | 4 |
| Belum | 20 |
| **Total** | **24** |

> Catatan: “Selesai” hanya bila ada bukti kode + perilaku sesuai kebutuhan. Banyak fondasi auth/DB ada, tetapi kebutuhan LKPD distraction-aware spesifik sebagian besar belum ada.

## Tabel Kebutuhan

| ID | Kebutuhan | Status | Bukti (path/route) | Catatan |
|---|---|---|---|---|
| F1 | Mode Fokus: 1 layar 1 tugas; LKPD 1-4 layar 0-5 (Persiapan–Evaluasi); tombol Lanjut aktif hanya setelah isian wajib + Checkpoint Fokus dijawab | Belum | Tidak ada route LKPD/mode fokus. Route murid saat ini: `src/app/murid/dashboard/page.tsx`, `src/app/murid/asesmen/[id]/page.tsx`. Tidak ada komponen layar 0-5/checkpoint. | Yang ada hanya halaman assessment pertanyaan biasa (`asesmen-client.tsx`) tanpa alur layar LKPD. |
| F2 | Deteksi keluar halaman: Page Visibility API + blur; saat kembali tampil pesan lembut (durasi + tugas sekarang); catat frekuensi & total durasi | Parsial | `src/app/murid/asesmen/[id]/asesmen-client.tsx` (visibilitychange/blur/fullscreen/beforeunload + log via action), `src/app/murid/asesmen/[id]/violation-actions.ts`, tabel log `assessment_violations` (SQL manual), dashboard guru: `src/components/dashboard/guru/violation-monitor.tsx` | Ada deteksi & log pelanggaran (juga copy/paste/cut), tapi bukan alur LKPD per layar, tidak ada pesan lembut “durasi keluar + tugas sekarang” sesuai format LKPD, tidak menyimpan total durasi off-page/frekuensi per layar LKPD, dan tidak ada model focus log sesuai ERD LKPD. |
| F3 | Menu Sumber: panel Kartu Info 1-4 & sumber resmi; tautan luar lewat tombol “Buka sumber” yang tercatat; Kartu Info tidak dihitung keluar; catat sumber dibuka & lama baca | Belum | Tidak ditemukan komponen menu sumber/kartu info/log akses sumber. `rg/Select-String` tidak menemukan implementasi terkait. | Belum ada tabel/log sumber. |
| F4 | Checkpoint Fokus: 1 pertanyaan sekali klik di akhir layar tertentu; jika salah tampil petunjuk; boleh coba lagi; catat ketepatan | Belum | Tidak ada komponen checkpoint fokus. Ada assessment biasa (`pertanyaan` guru & `asesmen` murid) tapi bukan checkpoint per layar LKPD. | Butuh model checkpoint response + UI khusus. |
| F5 | Deteksi idle: 2 menit tanpa interaksi -> pesan; LKPD 2 layar 3 = 3 menit; catat frekuensi & durasi | Belum | Tidak ditemukan idle detector LKPD. Satu-satunya “idle” di kode: `src/lib/db.ts` (`idleTimeoutMillis` koneksi DB). | Belum ada event idle/focus session. |
| F6 | Timer fase sesuai alokasi waktu per layar; peringatan sisa 2 menit; tidak mengunci pekerjaan; catat ketepatan waktu | Belum | Tidak ditemukan timer fase LKPD. | Belum ada metadata waktu per layar/log. |
| F7 | Refleksi fokus akhir tiap LKPD: skala 1-5, pilihan sumber gangguan, ringkasan data nyata murid | Belum | Tidak ditemukan halaman/komponen refleksi fokus. | Butuh schema + UI + agregasi data fokus murid. |
| F8 | Dasbor guru: status murid langsung (hijau aktif/kuning idle/merah keluar halaman) & kemajuan layar per kelompok; polling/SSE; ringkasan kelas tanpa peringkat/label murid | Parsial | Ada dashboard guru (`src/app/guru/dashboard/page.tsx`) dengan stat cards/class overview/chart/violation monitor. Violation monitor: `src/components/dashboard/guru/violation-monitor.tsx`. | Bukan dasbor live status per murid/per layar/per kelompok; tidak ada polling/SSE status aktif/idle/off-page; tidak ada kemajuan layar LKPD. |
| F9 | Simpan otomatis tiap 30 detik & saat pindah layar, dengan nomor versi anti-tabrakan; indikator status simpan terlihat | Belum | Tidak ada autosave 30 detik/versioning. Simpan manual ada pada assessment (`submitAssessmentAnswersAction`) dan speedgrader (autosave debounce skor). | Speedgrader menyimpan skor (bukan jawaban LKPD per layar) dan tidak pakai versioning konflik. |
| F10 | Log per murid per layar dengan stempel waktu; ekspor CSV & JSON (kode murid anonim) berisi metrik fokus/waktu/checkpoint | Belum | Tidak ada export CSV/JSON fokus. Tidak ada tabel log per layar LKPD. | Ada `assessment_violations` saja (bukan metrik lengkap F10). |
| F11 | Etika: Layar 0 tampilkan data apa dicatat & untuk apa (bahasa sederhana), centang “kesepakatan fokus” wajib; simpan persetujuan di tabel consents | Belum | Tidak ada layar 0 LKPD/consent. Schema Prisma tidak punya tabel `consents` (`prisma/schema.prisma`). | Ada field `consent` lokal UI di Kelas & Sesi (`kelas-sesi-client.tsx`, localStorage) tapi bukan persetujuan fokus LKPD di DB. |
| F12 | Identitas otomatis: nama & kelompok terisi dari akun; fitur kelompok & pilihan peran (pembaca label, pencari kode, pencatat, juru bicara) | Parsial | Identitas akun otomatis ada (`requireRole/getCurrentUser`, dashboard murid menampilkan nama). Kelompok kelas ada via `class_members` + form kelas (`src/app/guru/kelas/*`). | Belum ada pemilihan peran PBL (pembaca label/pencari kode/pencatat/juru bicara) dan binding ke alur LKPD. |
| L1 | LKPD 1 lengkap (kasus Minuman Biru Raka, dugaan awal, unggah foto komposisi, Tabel 1 dinamis+dropdown, grafik batang otomatis, analisis, simpulan, refleksi, Kartu Info 1) | Belum | Tidak ada route/komponen LKPD 1. | Tidak ada seed konten dari `docs/LKPD.md` (file juga tidak ada). |
| L2 | LKPD 2 lengkap (4 kasus A-D, Tabel 2 uji kunyit + unggah foto, tombol Sedang praktikum pause idle max 15 menit, kalkulator ADI, telaah bahan berbahaya, Laporan Uji Kelayakan, gallery walk, Kartu Info 2, aturan keselamatan Layar 0) | Belum | Tidak ada route/komponen LKPD 2. | Kalkulator ADI/logika belum ada. |
| L3 | LKPD 3 lengkap (kasus media sosial & Fajar, Jigsaw, diagram alur sebab-akibat, tabel perbandingan, Kartu Info 3A/3B, uji klaim unggahan) | Belum | Tidak ada route/komponen LKPD 3. | - |
| L4 | LKPD 4 lengkap (2 dilema + data lingkungan, matriks keputusan interaktif skor otomatis, alasan wajib, Ambil bukti dari LKPD 1-3, tambah kriteria, rencana tindakan/strategi penolakan asertif, evaluasi refleksi 10 menit, Kartu Info 4) | Belum | Tidak ada route/komponen LKPD 4. | - |
| V1 | Variant per kelas (da_on/da_off) ditetapkan server; murid tidak bisa mengubah; da_off konten sama & log tetap dicatat | Belum | Tidak ada field/logic variant di schema/auth/kelas. | Perlu kolom variant kelas + enforcement server-side + gating fitur DA. |
| B1 | Branding konsisten (bukan campur EduGuru/RuangSains); meta deskripsi IPA SMP zat aditif & adiktif; aset gambar login lokal dengan alt | Parsial | `src/app/layout.tsx` title "EduGuru...", deskripsi masih "Biologi, Fisika, dan Kimia SMP"; `src/app/login/page.tsx` title "Masuk | EduGuru". Sidebar/logo ada (`public/logo.png`, `src/components/dashboard/guru/sidebar.tsx`). | Masih ada campuran/legacy branding dan deskripsi belum sesuai materi zat aditif/adiktif. Perlu audit menyeluruh semua halaman/alt aset. |
| S1 | Keamanan: PIN di-hash (argon2/bcrypt), rate limit+lockout login, cookie httpOnly+SameSite, hapus/paksa ganti akun uji coba PIN lemah, audit log aksi guru | Parsial | PIN hash pakai `scrypt` (`src/lib/auth/password.ts`) — hashed tapi bukan argon2/bcrypt sesuai spesifikasi. Cookie session `httpOnly` + `sameSite:lax` (`src/lib/auth/session.ts`). Login route ada validasi dasar (`src/app/api/auth/login/route.ts`). `src/proxy.ts` guard route. | Belum ada rate limit/lockout login, belum ada audit log aksi guru, belum ada mekanisme hapus/paksa ganti akun PIN lemah. Hash scrypt kuat tapi tidak sesuai nama algoritma yang diminta. |

## Bukti pendukung tambahan
- Schema Prisma saat ini hanya mencakup subset: `schools/users/classes/grade_levels/modules/resources/assessments/assessment_items/assessment_attempts/ennis_indicators` (`prisma/schema.prisma`). Tidak ada tabel fokus/consent/variant/checkpoint/lkpd.
- Ada fitur exam monitor (pelanggaran) yang dicatat ke `assessment_violations` via raw SQL (`src/app/murid/asesmen/[id]/violation-actions.ts`) — bukan skema LKPD lengkap.
- Tidak ada test otomatis ditemukan (tidak ada folder `tests`/`__tests__`/Playwright config; `npm run lint`/test script belum disiapkan untuk kebutuhan ini).

## Prioritas tahap 1 yang direkomendasikan (sesuai instruksi)
1. Tambahkan `docs/LKPD.md` (sumber konten wajib) ke repo; tanpa ini konten L1-L4 tidak boleh dikarang.
2. Desain migrasi DB (variant kelas, consents, focus sessions/events, checkpoints, autosave versions, source access logs, LKPD progress/responses).
3. Implementasi fondasi F1/F9/F4/F2/F5/F6/F3 (engine LKPD + tracking).
4. F7/F10/F11/F12, lalu F8 dasbor live.
5. L1-L4 setelah konten LKPD tersedia.
6. V1/B1/S1 hardening.

## Status audit
- Audit TAHaP 0: **selesai (dengan gap blocker sumber konten LKPD.md)**.
- Implementasi TAHaP 1: **belum dimulai** pada audit ini.
