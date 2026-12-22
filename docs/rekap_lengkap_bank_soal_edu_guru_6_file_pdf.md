# Rekap Lengkap Perangkat Pembelajaran: Bank Soal Edu Guru

Dokumen ini merupakan **basis pengetahuan komprehensif dan spesifikasi implementasi website** yang dikompilasi dari **6 file PDF** di dalam folder Google Drive **Bank Soal Edu Guru** untuk materi **IPA Kelas IX — SMP Islam Binakheir School** (*Zat Aditif dan Zat Adiktif*, berbasis E-Modul *Problem Based Learning* / PBL dan Tes Berpikir Kritis Ennis).

Dokumen ini dirancang sedetail mungkin agar dapat langsung diumpankan ke AI pengembang website (sebagai basis data konten, skema database/JSON, struktur halaman multi-layar, formulir interaktif, logika kalkulator, grafik otomatis, dan rubrik penilaian guru).

> **Catatan Transparansi & Keterbatasan Akses Sumber:**
> * Seluruh 6 file di dalam folder berformat `.pdf` (bukan Google Docs).
> * Dari akses folder, isi setiap file hanya dapat dibaca dari halaman awal sampai sekitar pertengahan (terpotong pada sekitar **Soal 8** untuk Pretest A & B, serta **Bagian 3** untuk LKPD 1–4).
> * Saat tautan masing-masing file dibuka langsung untuk membaca halaman akhir, sistem mengembalikan `PERMISSION_DENIED`.
> * Oleh karena itu, **tidak ada bagian sumber yang terpotong yang dikarang sebagai fakta asli PDF**. Semua bagian yang tidak terbaca ditandai secara eksplisit dengan `[TERPOTONG DI SUMBER]`.
> * Bagian tambahan seperti **Rubrik Penilaian Umum Ennis (0–4)**, **Struktur Kolom Formulir Web**, **Logika Kalkulator ADI**, dan **Skema JSON** dipisahkan secara jelas sebagai **Rancangan Implementasi Teknis Website** untuk membantu AI pembuat web.

---

## Ringkasan Metadata Folder & Inventaris File

| Atribut | Detail |
| :--- | :--- |
| **Nama Folder** | Bank Soal Edu Guru |
| **Institusi** | SMP Islam Binakheir School |
| **Mata Pelajaran** | Ilmu Pengetahuan Alam (IPA) |
| **Jenjang / Kelas** | Kelas IX |
| **Topik Utama** | Zat Aditif dan Zat Adiktif |
| **Pendekatan Pedagogis** | E-Modul *Problem Based Learning* (PBL) & Tes Berpikir Kritis (Ennis) |
| **Terakhir Dimodifikasi** | 22 Desember 2026 |
| **Jumlah File** | 6 File PDF |

### Daftar 6 File PDF

| No | Nama File | Kategori | Cakupan Terbaca | Status Kelengkapan Teks |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `Pretest Bentuk A - Tes Berpikir Kritis Ennis (15 Soal).pdf` | Instrumen Evaluasi (Bentuk A) | Header, Kisi-kisi, Soal A1–A7, awal A8 | `A8–A15` `[TERPOTONG DI SUMBER]` |
| 2 | `Pretest Bentuk B - Tes Berpikir Kritis Ennis (15 Soal).pdf` | Instrumen Evaluasi (Bentuk B) | Header, Kisi-kisi, Soal B1–B7, awal B8 | `B8–B15` `[TERPOTONG DI SUMBER]` |
| 3 | `LKPD 1 - Apa Isi Jajananku (Klasifikasi Zat Aditif & Kode INS).pdf` | LKPD PBL (Layar 1–3) | Bagian 0, Bagian 1, Bagian 2, Bagian 3 s.d. Analisis No. 3 | Bagian 4–5 `[TERPOTONG DI SUMBER]` |
| 4 | `LKPD 2 - Layak Dimakan atau Tidak (Uji Kertas Kunyit & Kalkulator ADI).pdf` | LKPD PBL (45 Menit, 6 Layar) | Bagian 0, Bagian 1, Bagian 2, Bagian 3 s.d. Perhitungan ADI No. 3 | Bagian 4–5 `[TERPOTONG DI SUMBER]` |
| 5 | `LKPD 3 - Vape Itu Cuma Uap Air, Kan (Penyelidikan Jigsaw Zat Adiktif).pdf` | LKPD PBL (45 Menit, 6 Layar) | Bagian 0, Bagian 1, Bagian 2, Bagian 3 s.d. Analisis No. 2 | Bagian 4–5 `[TERPOTONG DI SUMBER]` |
| 6 | `LKPD 4 - Kalau Aku yang Ditawari, Apa Keputusanku (Matriks Keputusan & Komitmen).pdf` | LKPD PBL (45 Menit, 6 Layar) | Bagian 0, Bagian 1, Bagian 2, Bagian 3 s.d. Analisis No. 2 | Bagian 4–5 `[TERPOTONG DI SUMBER]` |

---

## 1. Pretest Bentuk A — Tes Berpikir Kritis (Ennis)

* **Nama File:** `Pretest Bentuk A - Tes Berpikir Kritis Ennis (15 Soal).pdf`
* **Jenis Instrumen:** Tes uraian (esai) berpikir kritis
* **Jumlah Butir:** 15 soal (`A1` sampai `A15`)
* **Skala Rubrik Penilaian:** `0–4` per soal
* **Skor Maksimal Total:** `60` poin ($15 \times 4 = 60$)

### 1.1 Komponen Header / Identitas Peserta Didik
Pada halaman awal dokumen tersedia kolom identitas peserta didik. Untuk implementasi form website, gunakan field:
* `nama_lengkap` (text, wajib)
* `kelas` (select/text, contoh: `IX-A`, `IX-B`, wajib)
* `nomor_absen` / `nis` (number/text, opsional/wajib sesuai kebijakan sekolah)
* `tanggal_pengerjaan` (date, auto-fill tanggal hari ini)

### 1.2 Tabel Kisi-Kisi 5 Indikator Berpikir Kritis Ennis (Bentuk A)

| Bagian | Indikator Berpikir Kritis (Ennis) | Kode Soal | Level Kognitif (Taksonomi Bloom Revisi) | Jumlah Soal | Skor Maks. Bagian |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Bagian 1** | *Elementary Clarification* (Memberikan Penjelasan Sederhana) | `A1`, `A2`, `A3` | C4 (Menganalisis) | 3 | 12 |
| **Bagian 2** | *Basic Support* (Membangun Keterampilan Dasar) | `A4`, `A5`, `A6` | C4 (Menganalisis) | 3 | 12 |
| **Bagian 3** | *Inference* (Menyimpulkan) | `A7`, `A8`, `A9` | C4 / C5 (Menganalisis / Mengevaluasi) | 3 | 12 |
| **Bagian 4** | *Advanced Clarification* (Memberikan Penjelasan Lanjut) | `A10`, `A11`, `A12` | C5 (Mengevaluasi) | 3 | 12 |
| **Bagian 5** | *Strategy and Tactics* (Mengatur Strategi dan Taktik) | `A13`, `A14`, `A15` | C5 / C6 (Mengevaluasi / Mencipta) | 3 | 12 |
| **Total** | **5 Indikator Ennis** | **A1 – A15** | **C4 – C6** | **15** | **60** |

### 1.3 Rincian Butir Soal Bentuk A (Satu per Satu)

* **A1** (*Elementary Clarification*, C4)
  * **Teks yang terbaca:** *"Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!"*
  * **Catatan Audit:** Teks identik/berulang dengan `A2`, `A3`, `A4`, `A6`, `A7`; stimulus kasus spesifik per soal tidak muncul di versi yang terbaca.
* **A2** (*Elementary Clarification*, C4)
  * **Teks yang terbaca:** *"Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!"*
* **A3** (*Elementary Clarification*, C4)
  * **Teks yang terbaca:** *"Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!"*
* **A4** (*Basic Support*, C4)
  * **Teks yang terbaca:** *"Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!"*
* **A5** (*Basic Support*, C4) — **Studi Kasus Kuantitatif Lengkap (ADI)**
  * **Subjek:** Murid dengan berat badan $40\text{ kg}$
  * **Data Tabel Produk:**

| Produk | Zat Aditif | Kode INS | Kandungan per Kemasan | Jumlah Konsumsi | Nilai ADI |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Produk X** | Natrium Benzoat | `INS 211` | $180\text{ mg/kemasan}$ | 2 kemasan | $5\text{ mg/kg BB/hari}$ |
| **Produk Y** | Siklamat | `INS 952` | $350\text{ mg/kemasan}$ | (data pembanding) | $11\text{ mg/kg BB/hari}$ |

  * **Verifikasi Perhitungan Ilmiah (untuk Kunci Jawaban & Validasi Website):**
    * Batas aman harian Produk X (Natrium Benzoat) untuk BB $40\text{ kg}$:
      $$40\text{ kg} \times 5\text{ mg/kg BB/hari} = 200\text{ mg/hari}$$
    * Total asupan Produk X (2 kemasan):
      $$2 \times 180\text{ mg} = 360\text{ mg}$$
    * Persentase terhadap ADI Produk X:
      $$\frac{360}{200} \times 100\% = 180\% \quad (\text{Melebihi batas aman / Indikator Merah})$$
    * Batas aman harian Produk Y (Siklamat) untuk BB $40\text{ kg}$:
      $$40\text{ kg} \times 11\text{ mg/kg BB/hari} = 440\text{ mg/hari}$$
* **A6** (*Basic Support*, C4)
  * **Teks yang terbaca:** *"Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!"*
* **A7** (*Inference*, C4 / C5)
  * **Teks yang terbaca:** *"Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!"*
* **A8** (*Inference*, C4 / C5)
  * **Teks yang terbaca:** `"Berdasarkan tab..."` `[TERPOTONG DI SUMBER]`
* **A9 – A15** (*Inference*, *Advanced Clarification*, *Strategy and Tactics*)
  * **Status:** `[TERPOTONG DI SUMBER]`

---

## 2. Pretest Bentuk B — Tes Berpikir Kritis (Ennis)

* **Nama File:** `Pretest Bentuk B - Tes Berpikir Kritis Ennis (15 Soal).pdf`
* **Jenis Instrumen:** Tes uraian (esai) berpikir kritis (versi paralel dari Bentuk A)
* **Jumlah Butir:** 15 soal (`B1` sampai `B15`)
* **Skala Rubrik Penilaian:** `0–4` per soal
* **Skor Maksimal Total:** `60` poin ($15 \times 4 = 60$)

### 2.1 Tabel Kisi-Kisi 5 Indikator Berpikir Kritis Ennis (Bentuk B)

| Bagian | Indikator Berpikir Kritis (Ennis) | Kode Soal | Level Kognitif | Jumlah Soal | Skor Maks. Bagian |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Bagian 1** | *Elementary Clarification* | `B1`, `B2`, `B3` | C4 | 3 | 12 |
| **Bagian 2** | *Basic Support* | `B4`, `B5`, `B6` | C4 | 3 | 12 |
| **Bagian 3** | *Inference* | `B7`, `B8`, `B9` | C4 / C5 | 3 | 12 |
| **Bagian 4** | *Advanced Clarification* | `B10`, `B11`, `B12` | C5 | 3 | 12 |
| **Bagian 5** | *Strategy and Tactics* | `B13`, `B14`, `B15` | C5 / C6 | 3 | 12 |
| **Total** | **5 Indikator Ennis** | **B1 – B15** | **C4 – C6** | **15** | **60** |

### 2.2 Rincian Butir Soal Bentuk B (Satu per Satu)

* **B1 – B4, B6, B7**
  * **Teks yang terbaca:** *"Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!"*
  * **Catatan Audit:** Sama seperti Bentuk A, instruksi seragam ini belum menyertakan teks kasus spesifik pada versi yang terbaca.
* **B5** (*Basic Support*, C4) — **Studi Kasus Tabel Uji Kertas Kunyit & Kadar Zat**

| Sampel | Hasil Uji Kertas Kunyit | Kandungan / Keterangan Label | Status Izin / Peringatan |
| :--- | :--- | :--- | :--- |
| **Sampel P** | Berubah menjadi **merah bata kecokelatan** | Indikasi senyawa basa/boraks (perlu verifikasi lanjutan) | Tanpa izin edar BPOM |
| **Sampel Q** | **Kuning tetap** | Mengandung kafein $95\text{ mg/kaleng}$ | Tidak dianjurkan untuk usia di bawah 18 tahun |

  * **Catatan Ilmiah (untuk Kunci Jawaban & Validasi Website):**
    * Perubahan kertas kunyit menjadi merah bata kecokelatan pada **Sampel P** mengindikasikan sifat basa (dugaan boraks, perlu uji konfirmasi laboratorium) dan **ketiadaan izin edar BPOM** menambah risiko keamanan pangan.
    * **Sampel Q** negatif terhadap indikator basa/boraks pada uji kertas kunyit, namun mengandung kafein tinggi ($95\text{ mg/kaleng}$) yang tidak dianjurkan bagi remaja di bawah 18 tahun.
* **B8** (*Inference*, C4 / C5)
  * **Teks yang terbaca:** `"Berdasarkan data..."` `[TERPOTONG DI SUMBER]`
* **B9 – B15** (*Inference*, *Advanced Clarification*, *Strategy and Tactics*)
  * **Status:** `[TERPOTONG DI SUMBER]`

### 2.3 Referensi Rubrik Penilaian Umum (Skala 0–4) untuk Panel Guru di Website
> *Catatan: Bagian ini adalah panduan teknis implementasi fitur penilaian di website agar konsisten dengan skala `0–4` dan skor maks `60` yang tertera pada Pretest A & B.*

| Skor | Kategori | Deskripsi Umum Jawaban Peserta Didik |
| :--- | :--- | :--- |
| **4** | Sangat Baik | Analisis tepat, lengkap, menyertakan bukti/perhitungan ilmiah akurat, dan kesimpulan logis. |
| **3** | Baik | Analisis sebagian besar tepat dengan bukti ilmiah relevan, tetapi kurang sedikit detail. |
| **2** | Cukup | Jawaban memuat sebagian konsep benar, namun bukti/alasan kurang kuat atau ada kesalahan kecil. |
| **1** | Kurang | Jawaban sangat terbatas, tidak disertai bukti ilmiah memadai, atau hanya menebak. |
| **0** | Tidak Menjawab / Salah | Tidak ada jawaban atau konsep sama sekali tidak relevan. |

**Rumus Nilai Akhir Pretest (Skala 100):**
$$\text{Nilai Akhir} = \frac{\text{Total Skor (0–60)}}{60} \times 100$$

---

## 3. LKPD 1 — Apa Isi Jajananku? (Klasifikasi Zat Aditif & Kode INS)

* **Nama File:** `LKPD 1 - Apa Isi Jajananku (Klasifikasi Zat Aditif & Kode INS).pdf`
* **Topik:** Klasifikasi Zat Aditif dan Pembacaan Kode INS pada Label Kemasan

### 3.1 Bagian 0: Persiapan
* **Identitas:** Nama anggota kelompok, kelas, tanggal.
* **Daftar Cek Kesiapan (Checklist):**
  * [ ] Membawa **3–4 kemasan jajanan/minuman**.
  * [ ] Membaca aturan **Satu Layar Satu Tugas**.
  * [ ] Menyiapkan **Kartu Info 1**.

### 3.2 Bagian 1: Orientasi (Layar 1)
* **Kasus Pemantik: "Minuman Biru Raka"**
  * **Klaim pada label:** `"0% Gula"` — namun rasa minuman tetap sangat manis.
  * **Daftar komposisi pada label:**
    1. Asam sitrat (`INS 330`) — pengatur keasaman
    2. Sukralosa (`INS 955`) — pemanis buatan
    3. Asesulfam-K (`INS 950`) — pemanis buatan
    4. Perisa sintetis blueberry — pemberi aroma/rasa
    5. Natrium benzoat (`INS 211`) — pengawet
    6. Biru berlian FCF (`INS 133`) — pewarna sintetis
* **Media Interaktif:** Observasi objek 3D botol **360°** (untuk memutar kemasan dan memeriksa label komposisi).
* **Aktivitas:** 3 soal dugaan awal.
* **Validasi Tahap:** **Checkpoint Fokus 1** (gate/tombol konfirmasi sebelum lanjut ke Layar 2).

### 3.3 Bagian 2: Organisasi (Layar 2)
* **Pembagian Peran Kelompok** (disediakan ruang input nama per peran).
* **Perumusan Pertanyaan Penyelidikan** (input pertanyaan kunci kelompok).
* **Tabel Daftar 3–4 Produk Jajanan Kelompok** (saran kolom web: `No`, `Nama Produk`, `Merek`, `Jenis Kemasan`, `Daftar Komposisi Lengkap`).

### 3.4 Bagian 3: Penyelidikan (Layar 3)
* **Tabel 1: Klasifikasi Zat Aditif** (saran kolom web: `No`, `Nama Produk`, `Nama Bahan`, `Kode INS`, `Golongan Zat Aditif`, `Fungsi`, `Sumber: Alami/Sintetis`).
* **Rekap Grafik Batang per 8 Golongan Zat Aditif:**
  1. Pewarna
  2. Pemanis
  3. Pengawet
  4. Penguat rasa
  5. Pengental / pengemulsi
  6. Pengatur keasaman
  7. Antioksidan
  8. Lainnya
* **Pertanyaan Analisis Mendalam:**
  * Terpotong pada soal **No. 3** `[TERPOTONG DI SUMBER]`.
* **Bagian Selanjutnya (Bagian 4, Bagian 5, Refleksi):** `[TERPOTONG DI SUMBER]`.

---

## 4. LKPD 2 — Layak Dimakan atau Tidak? (Uji Kertas Kunyit & Kalkulator ADI)

* **Nama File:** `LKPD 2 - Layak Dimakan atau Tidak (Uji Kertas Kunyit & Kalkulator ADI).pdf`
* **Alokasi Waktu & Struktur Layar:** **45 Menit**, **6 Layar**

### 4.1 Bagian 0: Persiapan
* Kolom identitas peserta didik / kelompok.
* Kesepakatan mode fokus.
* **Aturan Keselamatan Kerja Laboratorium:**
  * Dilarang mencicipi sampel uji.
  * Menjaga kebersihan area kerja.
  * Menggunakan pipet sesuai prosedur.

### 4.2 Bagian 1: Orientasi
* **4 Kasus Pemantik:**

| Kode | Deskripsi Kasus Pemantik | Fokus Dugaan Ilmiah |
| :--- | :--- | :--- |
| **Kasus A** | Bakso kenyal tahan 3 hari pada suhu ruang | Dugaan bahan pengawet/pengenyal terlarang (mis. boraks/formalin) |
| **Kasus B** | Kirana (BB $45\text{ kg}$) meminum 3 botol minuman jeruk berisi $200\text{ mg}$ siklamat per botol | Evaluasi batas aman ADI pemanis sintetis |
| **Kasus C** | Kerupuk merah muda mencolok yang meninggalkan bekas warna di tangan | Dugaan pewarna sintetis non-pangan |
| **Kasus D** | Tahu kaku berbau menyengat dan tidak dihinggapi lalat | Dugaan bahan pengawet non-pangan |

* **Media Interaktif:** Simulasi objek 3D kertas kunyit.
* **Aktivitas:** 2 soal dugaan awal.
* **Validasi Tahap:** **Checkpoint Fokus 1**.

### 4.3 Bagian 2: Organisasi
* Pemilihan kasus kelompok (**A, B, C, atau D**).
* Perumusan pertanyaan penyelidikan.

### 4.4 Bagian 3: Penyelidikan
* **Tabel 2 — Uji Kertas Kunyit:**
  * **Kontrol negatif:** air murni (warna tetap kuning).
  * **Kontrol positif:** boraks (warna berubah menjadi merah bata kecokelatan).
  * Kolom sampel uji kelompok, perubahan warna, dan interpretasi.
* **Panduan Kalkulator ADI JECFA:**

| Jenis Pemanis | Kode INS | Nilai ADI JECFA |
| :--- | :--- | :--- |
| **Aspartam** | `INS 951` | $40\text{ mg/kg BB/hari}$ |
| **Siklamat** | `INS 952` | $11\text{ mg/kg BB/hari}$ |

* **Indikator Warna Status Keamanan Kalkulator ADI:**
  * **Hijau (Aman):** $< 80\%$ dari ADI
  * **Kuning (Waspada):** $80\% - 100\%$ dari ADI
  * **Merah (Melebihi Batas):** $> 100\%$ dari ADI
* **Rumus Kalkulator ADI untuk Implementasi Web:**
  $$\text{Batas Harian (mg)} = \text{Berat Badan (kg)} \times \text{Nilai ADI (mg/kg BB/hari)}$$
  $$\text{Total Asupan (mg)} = \text{Kadar per Kemasan (mg)} \times \text{Jumlah Kemasan}$$
  $$\text{Persentase ADI (\%)} = \frac{\text{Total Asupan}}{\text{Batas Harian}} \times 100\%$$
* **Verifikasi Kasus B (Kirana, BB $45\text{ kg}$):**
  * Batas aman siklamat: $45 \times 11 = 495\text{ mg/hari}$.
  * Total konsumsi (3 botol $\times 200\text{ mg}$): $600\text{ mg}$.
  * Persentase ADI: $\frac{600}{495} \times 100\% \approx 121.2\%$ (**Indikator Merah**).
* **Pertanyaan Perhitungan ADI:** Terpotong pada soal **No. 3** `[TERPOTONG DI SUMBER]`.
* **Bagian Selanjutnya (Bagian 4–5 / Layar 4–6):** `[TERPOTONG DI SUMBER]`.

---

## 5. LKPD 3 — Vape Itu Cuma Uap Air, Kan? (Penyelidikan Jigsaw Zat Adiktif)

* **Nama File:** `LKPD 3 - Vape Itu Cuma Uap Air, Kan (Penyelidikan Jigsaw Zat Adiktif).pdf`
* **Alokasi Waktu & Struktur Layar:** **45 Menit**, **6 Layar**

### 5.1 Bagian 0: Persiapan
* Kolom identitas peserta didik / kelompok.
* Kesepakatan mode fokus.

### 5.2 Bagian 1: Orientasi
* **2 Kasus Pemantik:**
  * **Kasus 1:** Unggahan media sosial yang mengklaim vape aman karena *"hanya uap air tanpa tar"*.
  * **Kasus 2 (*"Fajar dan Kopi"*):** Mengonsumsi 1 kaleng minuman energi + 2 gelas kopi susu per hari saat ujian, lalu mengalami sakit kepala dan lemas saat berhenti.
* **Media Interaktif:** Observasi objek 3D vape dan partikel aerosol.
* **Aktivitas:** 2 soal dugaan awal.
* **Validasi Tahap:** **Checkpoint Fokus 1**.

### 5.3 Bagian 2: Organisasi
* **Pembagian 4 Bidang Ahli Jigsaw:**
  * **Bidang A:** Nikotin
  * **Bidang B:** Kafein
  * **Bidang C:** Alkohol
  * **Bidang D:** Narkotika & Psikotropika
* Perumusan pertanyaan penyelidikan.

### 5.4 Bagian 3: Penyelidikan
* **Tabel Rantai Sebab-Akibat (5 Tahap):** (input berurutan dari paparan awal $\rightarrow$ mekanisme dalam tubuh $\rightarrow$ efek jangka pendek $\rightarrow$ toleransi/gejala putus zat $\rightarrow$ dampak jangka panjang).
* **Tabel Perbandingan 4 Golongan Zat Adiktif:** (digunakan saat sesi berbagi dari kelompok ahli kembali ke kelompok asal).
* **Pertanyaan Analisis Mendalam:** Terkait peran **dopamin** dan **sistem penghargaan otak**, terpotong pada soal **No. 2** `[TERPOTONG DI SUMBER]`.
* **Bagian Selanjutnya (Bagian 4–5 / Layar 4–6):** `[TERPOTONG DI SUMBER]`.

---

## 6. LKPD 4 — Kalau Aku yang Ditawari, Apa Keputusanku? (Matriks Keputusan & Komitmen)

* **Nama File:** `LKPD 4 - Kalau Aku yang Ditawari, Apa Keputusanku (Matriks Keputusan & Komitmen).pdf`
* **Alokasi Waktu & Struktur Layar:** **45 Menit**, **6 Layar**

### 6.1 Bagian 0: Persiapan
* Kolom identitas peserta didik / kelompok.
* Kesepakatan mode fokus.

### 6.2 Bagian 1: Orientasi
* **2 Dilema Pemantik:**
  * **Dilema 1:** Dimas ditawari vape rasa mangga oleh teman futsal.
    * **Target Luaran:** **Skrip Penolakan Asertif 4 Langkah**.
  * **Dilema 2:** Nisa (bendahara kelas) tergoda membeli jajanan murah berwarna mencolok tanpa izin edar untuk acara *class meeting*.
    * **Target Luaran:** **Poster Edukasi via Canva**.
* **Data Dampak Lingkungan & Sosial:**
  * Puntung selulosa asetat
  * Limbah baterai litium vape
  * Dampak perokok pasif
  * Sampah plastik
* **Media Interaktif:** Observasi objek 3D **Neraca Keputusan Ilmiah**.
* **Aktivitas:** 2 soal dugaan awal.
* **Validasi Tahap:** **Checkpoint Fokus 1**.

### 6.3 Bagian 2: Organisasi
* Pemilihan dilema (**Dilema 1** atau **Dilema 2**).
* Penyusunan **minimal 3 alternatif keputusan**.

### 6.4 Bagian 3: Penyelidikan
* **Matriks Keputusan Multikriteria:**
  * Skala penilaian: `1–3` disertai kolom **alasan wajib** untuk setiap skor.
  * **6 Kriteria Evaluasi:**
    1. Kesehatan diri
    2. Dampak bagi orang lain
    3. Dampak bagi lingkungan
    4. Nilai agama & adab
    5. Konsekuensi sosial / biaya
    6. Kriteria buatan kelompok
* **Pertanyaan Analisis Mendalam:** Terpotong pada soal **No. 2** `[TERPOTONG DI SUMBER]`.
* **Bagian Selanjutnya (Bagian 4–5 / Layar 4–6):** `[TERPOTONG DI SUMBER]`.

---

## 7. Skema Data JSON & Blueprint Teknis untuk AI Pengembang Website

Bagian ini siap disalin langsung sebagai referensi arsitektur aplikasi web (React / Next.js / HTML tunggal).

### 7.1 Contoh Skema Data JSON Ringkas

```json
{
  "metadata": {
    "folder": "Bank Soal Edu Guru",
    "sekolah": "SMP Islam Binakheir School",
    "mapel": "IPA",
    "kelas": "IX",
    "topik": "Zat Aditif dan Zat Adiktif",
    "pendekatan": ["PBL", "Tes Berpikir Kritis Ennis"],
    "total_file": 6
  },
  "pretest": {
    "skala_per_soal": [0, 4],
    "jumlah_soal": 15,
    "skor_maksimal": 60,
    "indikator_ennis": [
      { "bagian": 1, "nama": "Elementary Clarification", "level": "C4", "kode_A": ["A1","A2","A3"], "kode_B": ["B1","B2","B3"] },
      { "bagian": 2, "nama": "Basic Support", "level": "C4", "kode_A": ["A4","A5","A6"], "kode_B": ["B4","B5","B6"] },
      { "bagian": 3, "nama": "Inference", "level": "C4/C5", "kode_A": ["A7","A8","A9"], "kode_B": ["B7","B8","B9"] },
      { "bagian": 4, "nama": "Advanced Clarification", "level": "C5", "kode_A": ["A10","A11","A12"], "kode_B": ["B10","B11","B12"] },
      { "bagian": 5, "nama": "Strategy and Tactics", "level": "C5/C6", "kode_A": ["A13","A14","A15"], "kode_B": ["B13","B14","B15"] }
    ]
  },
  "kalkulator_adi_jecfa": {
    "aspartam": { "ins": "INS 951", "adi_mg_per_kg": 40 },
    "siklamat": { "ins": "INS 952", "adi_mg_per_kg": 11 },
    "natrium_benzoat": { "ins": "INS 211", "adi_mg_per_kg": 5 },
    "indikator_warna": {
      "hijau": "< 80%",
      "kuning": "80% - 100%",
      "merah": "> 100%"
    }
  }
}
```

### 7.2 Daftar Modul & Fitur Website yang Direkomendasikan
1. **Beranda / Dashboard E-Modul:** Kartu navigasi untuk `Pretest A`, `Pretest B`, `LKPD 1`, `LKPD 2`, `LKPD 3`, dan `LKPD 4` dengan indikator progres pengerjaan siswa.
2. **Modul `Pretest A` & `Pretest B`:** Form 15 soal esai bertahap per indikator Ennis + fitur simpan draf + dashboard guru untuk penilaian skor `0–4` otomatis menjadi nilai skala `60` dan `100`.
3. **Modul `LKPD 1`:** Viewer objek 3D botol 360°, checklist kesiapan, form dinamis 3–4 produk kemasan, Tabel 1 Klasifikasi INS, dan **grafik batang otomatis** untuk 8 golongan zat aditif.
4. **Modul `LKPD 2`:** Pemilihan kasus (A–D), Tabel 2 Uji Kertas Kunyit (kontrol negatif & positif), dan **Kalkulator ADI JECFA interaktif** dengan badge warna Hijau / Kuning / Merah.
5. **Modul `LKPD 3`:** Tab kolaboratif *Jigsaw* 4 bidang (Nikotin, Kafein, Alkohol, Narkotika & Psikotropika), Tabel Rantai Sebab-Akibat 5 Tahap, dan Tabel Perbandingan.
6. **Modul `LKPD 4`:** Pilihan dilema (Dimas / Nisa), **Matriks Keputusan Multikriteria interaktif** (3+ alternatif $\times$ 6 kriteria, skor `1–3` + alasan wajib + total otomatis), serta form luaran (Skrip Penolakan Asertif 4 Langkah / tautan Poster Canva).