export type LkpdId = "lkpd-1" | "lkpd-2" | "lkpd-3" | "lkpd-4";

export type LkpdMeta = {
  id: LkpdId;
  order: number;
  title: string;
  subtitle: string;
  theme: string;
  duration: string;
  tujuan: string;
};

export const LKPD_LIST: LkpdMeta[] = [
  {
    id: "lkpd-1",
    order: 1,
    title: "Apa Isi Jajananku?",
    subtitle: "Klasifikasi Zat Aditif & Kode INS",
    theme: "Zat Aditif",
    duration: "45 menit",
    tujuan:
      "Mengidentifikasi dan mengklasifikasikan zat aditif pada label kemasan jajanan/minuman berdasarkan kode INS dan golongannya.",
  },
  {
    id: "lkpd-2",
    order: 2,
    title: "Layak Dimakan atau Tidak?",
    subtitle: "Uji Kertas Kunyit & Kalkulator ADI",
    theme: "Keamanan Pangan",
    duration: "45 menit",
    tujuan:
      "Menganalisis keamanan pangan melalui indikasi uji kertas kunyit dan perhitungan batas aman konsumsi (ADI/JECFA).",
  },
  {
    id: "lkpd-3",
    order: 3,
    title: "Vape Itu Cuma Uap Air, Kan?",
    subtitle: "Penyelidikan Jigsaw Zat Adiktif",
    theme: "Zat Adiktif",
    duration: "45 menit",
    tujuan:
      "Menyelidiki dampak zat adiktif (nikotin, kafein, alkohol, narkotika/psikotropika) melalui pembelajaran Jigsaw.",
  },
  {
    id: "lkpd-4",
    order: 4,
    title: "Apa Keputusanku?",
    subtitle: "Matriks Keputusan & Komitmen",
    theme: "Pengambilan Keputusan",
    duration: "45 menit",
    tujuan:
      "Mengambil keputusan sehat dan bertanggung jawab menggunakan matriks keputusan multikriteria.",
  },
];

export type Checkpoint = {
  id: string;
  prompt: string;
  options: { key: string; text: string }[];
  answer: string;
  feedbackWrong: string;
};

export type LkpdScreen = {
  id: string;
  label: string;
  title: string;
  type: "persiapan" | "Masalah" | "Rencana" | "Selidiki" | "Sajikan" | "Evaluasi";
  durationMin?: number;
};

export const LKPD_SCREENS: LkpdScreen[] = [
  { id: "s0", label: "1. Persiapan", title: "Persiapan", type: "persiapan", durationMin: 3 },
  { id: "s1", label: "2. Masalah", title: "Masalah", type: "Masalah", durationMin: 7 },
  { id: "s2", label: "3. Rencana", title: "Rencana", type: "Rencana", durationMin: 5 },
  { id: "s3", label: "4. Selidiki", title: "Selidiki", type: "Selidiki", durationMin: 20 },
  { id: "s4", label: "5. Sajikan", title: "Sajikan", type: "Sajikan", durationMin: 7 },
  { id: "s5", label: "6. Evaluasi", title: "Evaluasi", type: "Evaluasi", durationMin: 7 },
];

export const LKPD_1 = {
  meta: LKPD_LIST[0],
  screens: LKPD_SCREENS,
  persiapan: {
    checklist: [
      "Membawa/menyiapkan 3–4 kemasan jajanan/minuman beserta label komposisinya.",
      "Membaca petunjuk pengerjaan \"Satu Layar Satu Tugas\" dan memahami aturan fokus non-hukuman.",
      "Menyiapkan Kartu Info 1 (Daftar Kode INS & Golongan Zat Aditif) sebagai rujukan.",
    ],
  },
  kasus: {
    title: "Kasus Pemantik: Minuman Biru Raka",
    narasi:
      "Sepulang sekolah, Raka membeli minuman botol berwarna hijau terang. Di botolnya tertulis besar-besar \"0% Gula\". Ternyata rasanya sangat manis. Raka bingung: kalau tidak ada gulanya, mengapa bisa semanis ini? Dari mana pula warna birunya, padahal tidak ada buah berwarna biru seterang itu?",
    komposisi: [
      "Asam sitrat (INS 330) — pengatur keasaman",
      "Sukralosa (INS 955) — pemanis buatan",
      "Asesulfam-K (INS 950) — pemanis buatan",
      "Perisa sintetis blueberry — pemberi aroma/rasa",
      "Natrium benzoat (INS 211) — pengawet",
      "Biru berlian FCF (INS 133) — pewarna sintetis",
    ],
  },
  dugaanAwal: [
    "Menurutmu, apa yang membuat minuman Raka terasa manis padahal tertulis \"0% Gula\"?",
    "Dari mana warna birunya berasal? Jelaskan dugaanmu.",
    "Apakah minuman ini berbahaya? Mengapa kamu berpendapat begitu?",
  ],
  checkpoint1: {
    id: "lkpd1-cp1",
    prompt: "Ada berapa zat dalam komposisi minuman Raka yang memiliki kode INS?",
    options: [
      { key: "a", text: "3" },
      { key: "b", text: "4" },
      { key: "c", text: "5" },
      { key: "d", text: "6" },
    ],
    answer: "c",
    feedbackWrong: "Belum tepat. Petunjuk bagian yang perlu dibaca ulang: Putar botol 3D ke sisi belakang (atau lihat gambar cadangan label belakang) lalu hitung bahan yang mencantumkan kode INS.",
  } satisfies Checkpoint,
  peranKelompok: ["Pembaca Label & Komposisi", "Pencari Kode INS & Golongan", "Pencatat Data & Grafik", "Juru Bicara / Presenter"],
  tabel1Kolom: ["No", "Nama Merk (Bagian 2)", "Nama Bahan Zat Aditif", "Kode INS", "Golongan", "Fungsi", "Alami/Sintetis"],
  golonganZatAditif: [
    "Pewarna",
    "Pemanis",
    "Pengawet",
    "Penguat Rasa",
    "Pengental / Pengemulsi",
    "Pengatur Keasaman",
    "Antioksidan",
    "Lainnya",
  ],
  analisis: [
    {
      q: "Produk mana yang paling banyak mengandung zat aditif sintetis? Tunjukkan buktinya dari Tabel 1.",
      placeholder: "Sebutkan nama merk produk & jumlah zat sintetisnya...",
      alasanPlaceholder: "Tulis penjelasanmu di sini...",
      minWords: 10,
      requireKarena: true,
    },
    {
      q: "Pilih satu zat aditif dari tabelmu. Mengapa produsen menambahkannya, dan apa yang terjadi jika zat itu tidak ditambahkan?",
      placeholder: "Nama zat, alasan produsen, & dampaknya pada produk...",
      alasanPlaceholder: "Tulis penjelasanmu di sini...",
      minWords: 10,
      requireKarena: true,
    },
    {
      q: "Kembali ke minuman Raka. Zat apa yang membuatnya manis dan berwarna biru? Gunakan data dari Kartu Info 1.",
      placeholder: "Sebutkan nama bahan & kode INS berdasarkan Kartu Info 1...",
      alasanPlaceholder: "Tulis penjelasanmu di sini...",
      minWords: 10,
      requireKarena: true,
    },
    {
      q: "Salsa berkata, \"Pokoknya semua yang sintetis itu racun, yang alami pasti aman.\" Setujukah kamu? Jelaskan dengan Klaim + Bukti + Alasan Ilmiah (Kartu Info 1).",
      placeholder: "Klaim (Setuju/Tidak) + contoh zat dari Kartu Info 1 + alasan ilmiah...",
      alasanPlaceholder: "Tulis penjelasanmu di sini...",
      minWords: 10,
      requireKarena: true,
    },
  ],
  checkpoint2: {
    id: "lkpd1-cp2",
    prompt: "Menurut Kartu Info 1, rentang kode INS 950–969 (seperti 950 dan 955 pada minuman Raka) termasuk zat aditif golongan apa?",
    options: [
      { key: "a", text: "Pengawet" },
      { key: "b", text: "Pewarna" },
      { key: "c", text: "Pemanis" },
      { key: "d", text: "Pengatur Keasaman" },
    ],
    answer: "c",
    feedbackWrong: "Belum tepat. Petunjuk bagian yang perlu dibaca ulang: Buka Kartu Info 1 dan periksa kolom Contoh Sintetis (INS) untuk kode 950–969.",
  } satisfies Checkpoint,
  refleksi: [
    {
      q: "Bagian mana yang paling membuatmu sulit fokus?",
      placeholder: "Ceritakan bagian tugas atau kondisi yang paling mengganggu fokusmu beserta alasannya (minimal 10 kata)...",
      guide: "Jelaskan jawabanmu lebih lengkap (minimal 10 kata). Gunakan kata 'karena' untuk menyertakan alasan.",
      minWords: 10,
      requireKarena: true,
    },
    {
      q: "Apa satu strategi yang akan kamu coba di pertemuan berikutnya?",
      placeholder: "Tuliskan satu langkah konkret yang akan kamu terapkan pada pertemuan berikutnya (minimal 10 kata)...",
      guide: "Jelaskan jawabanmu lebih lengkap (minimal 10 kata). Gunakan kata 'karena' untuk menyertakan alasan.",
      minWords: 10,
      requireKarena: true,
    },
  ],
};

export const LKPD_2 = {
  meta: LKPD_LIST[1],
  screens: LKPD_SCREENS,
  persiapan: {
    checklist: [
      "Membaca aturan Satu Layar Satu Tugas dan mode fokus non-hukuman.",
      "Menyiapkan data/bahan uji sesuai arahan guru.",
      "Memahami aturan keselamatan kerja laboratorium.",
    ],
  },
  kasus: [
    { kode: "A", judul: "Bakso kenyal tahan 3 hari", deskripsi: "Bakso kenyal tahan 3 hari pada suhu ruang.", fokus: "Dugaan bahan pengawet/pengenyal terlarang (mis. boraks/formalin)." },
    { kode: "B", judul: "Minuman siklamat Kirana", deskripsi: "Kirana (BB 45 kg) meminum 3 botol minuman jeruk berisi 200 mg siklamat per botol.", fokus: "Evaluasi batas aman ADI pemanis sintetis." },
    { kode: "C", judul: "Kerupuk merah mencolok", deskripsi: "Kerupuk merah muda mencolok yang meninggalkan bekas warna di tangan.", fokus: "Dugaan pewarna sintetis non-pangan." },
    { kode: "D", judul: "Tahu kaku berbau menyengat", deskripsi: "Tahu kaku berbau menyengat dan tidak dihinggapi lalat.", fokus: "Dugaan bahan pengawet non-pangan." },
  ],
  dugaanAwal: [
    "Berdasarkan kasus yang dipilih, apa dugaan awalmu tentang keamanan pangan tersebut?",
    "Bukti apa yang kamu perlukan untuk membuktikan dugaanmu?",
  ],
  checkpoint1: {
    id: "lkpd2-cp1",
    prompt: "Apa tujuan utama penyelidikan LKPD 2 ini?",
    options: [
      { key: "a", text: "Menentukan makanan paling enak" },
      { key: "b", text: "Menilai kelayakan pangan berdasarkan bukti uji dan perhitungan ADI" },
      { key: "c", text: "Mempromosikan produk kemasan" },
      { key: "d", text: "Menghafal nama-nama zat aditif" },
    ],
    answer: "b",
    feedbackWrong: "Ingat tujuan LKPD 2: menilai layak/tidaknya pangan berdasarkan bukti, bukan selera.",
  } satisfies Checkpoint,
  ujiKunyit: {
    kontrolNegatif: "Air murni (warna tetap kuning)",
    kontrolPositif: "Boraks (warna berubah menjadi merah bata kecokelatan)",
  },
  adi: {
    data: [
      { nama: "Aspartam", ins: "INS 951", adi: 40 },
      { nama: "Siklamat", ins: "INS 952", adi: 11 },
      { nama: "Natrium Benzoat", ins: "INS 211", adi: 5 },
    ],
    indikator: [
      { label: "Hijau (Aman)", rule: "< 80%" },
      { label: "Kuning (Waspada)", rule: "80% - 100%" },
      { label: "Merah (Melebihi Batas)", rule: "> 100%" },
    ],
    contohKasusB: {
      bb: 45,
      kadarPerBotol: 200,
      jumlah: 3,
      adi: 11,
      batasHarian: 495,
      totalAsupan: 600,
      persen: 121.2,
      status: "Merah (Melebihi Batas)",
    },
  },
  checkpoint2: {
    id: "lkpd2-cp2",
    prompt: "Jika BB 45 kg dan ADI siklamat 11 mg/kg BB/hari, berapa batas aman hariannya?",
    options: [
      { key: "a", text: "200 mg/hari" },
      { key: "b", text: "495 mg/hari" },
      { key: "c", text: "600 mg/hari" },
      { key: "d", text: "45 mg/hari" },
    ],
    answer: "b",
    feedbackWrong: "Hitung: BB × ADI = 45 × 11 = 495 mg/hari.",
  } satisfies Checkpoint,
};

export const LKPD_3 = {
  meta: LKPD_LIST[2],
  screens: LKPD_SCREENS,
  persiapan: { checklist: ["Membaca aturan mode fokus.", "Siap bekerja dalam kelompok Jigsaw (4 bidang ahli)."] },
  kasus: [
    { title: "Kasus 1: Klaim Vape Aman", deskripsi: "Unggahan media sosial mengklaim vape aman karena \"hanya uap air tanpa tar\"." },
    { title: "Kasus 2: Fajar dan Kopi", deskripsi: "Mengonsumsi 1 kaleng minuman energi + 2 gelas kopi susu per hari saat ujian, lalu mengalami sakit kepala dan lemas saat berhenti." },
  ],
  dugaanAwal: [
    "Apakah klaim \"vape hanya uap air\" bisa dipercaya? Jelaskan alasan awalmu.",
    "Mengapa Fajar sakit kepala dan lemas saat berhenti konsumsi kafein?",
  ],
  checkpoint1: {
    id: "lkpd3-cp1",
    prompt: "Masalah utama yang diselidiki pada LKPD 3 adalah...",
    options: [
      { key: "a", text: "Cara membuat minuman energi" },
      { key: "b", text: "Dampak zat adiktif dan mekanisme ketergantungan pada tubuh" },
      { key: "c", text: "Harga vape di pasaran" },
      { key: "d", text: "Cara iklan media sosial dibuat" },
    ],
    answer: "b",
    feedbackWrong: "Fokus LKPD 3: zat adiktif, efeknya pada tubuh, dan ketergantungan.",
  } satisfies Checkpoint,
  bidangJigsaw: [
    { kode: "A", nama: "Nikotin" },
    { kode: "B", nama: "Kafein" },
    { kode: "C", nama: "Alkohol" },
    { kode: "D", nama: "Narkotika & Psikotropika" },
  ],
  tabelRantai: ["Paparan awal", "Mekanisme dalam tubuh", "Efek jangka pendek", "Toleransi / gejala putus zat", "Dampak jangka panjang"],
  checkpoint2: {
    id: "lkpd3-cp2",
    prompt: "Pada mekanisme adiksi, zat adiktif terutama memengaruhi sistem penghargaan otak yang melibatkan...",
    options: [
      { key: "a", text: "Dopamin" },
      { key: "b", text: "Kalsium tulang" },
      { key: "c", text: "Vitamin C" },
      { key: "d", text: "Serat makanan" },
    ],
    answer: "a",
    feedbackWrong: "Cek kembali materi: zat adiktif memicu pelepasan dopamin pada sistem reward otak.",
  } satisfies Checkpoint,
};

export const LKPD_4 = {
  meta: LKPD_LIST[3],
  screens: LKPD_SCREENS,
  persiapan: { checklist: ["Membaca aturan mode fokus.", "Siap berdiskusi mengambil keputusan berbasis bukti."] },
  dilema: [
    { kode: "1", title: "Dilema 1: Dimas ditawari vape", deskripsi: "Dimas ditawari vape rasa mangga oleh teman futsal.", luaran: "Skrip Penolakan Asertif 4 Langkah" },
    { kode: "2", title: "Dilema 2: Nisa bendahara kelas", deskripsi: "Nisa (bendahara kelas) tergoda membeli jajanan murah berwarna mencolok tanpa izin edar untuk acara class meeting.", luaran: "Poster Edukasi via Canva" },
  ],
  dugaanAwal: [
    "Apa keputusan awalmu pada dilema yang dipilih? Mengapa?",
    "Apa konsekuensi yang paling kamu khawatirkan dari keputusan itu?",
  ],
  checkpoint1: {
    id: "lkpd4-cp1",
    prompt: "Tujuan utama LKPD 4 adalah...",
    options: [
      { key: "a", text: "Memilih produk paling murah" },
      { key: "b", text: "Mengambil keputusan sehat dengan pertimbangan multikriteria" },
      { key: "c", text: "Mengikuti keputusan teman" },
      { key: "d", text: "Membuat iklan produk" },
    ],
    answer: "b",
    feedbackWrong: "LKPD 4 melatih pengambilan keputusan berbasis kriteria dan bukti.",
  } satisfies Checkpoint,
  kriteria: [
    "Kesehatan diri",
    "Dampak bagi orang lain",
    "Dampak bagi lingkungan",
    "Nilai agama & adab",
    "Konsekuensi sosial / biaya",
    "Kriteria buatan kelompok",
  ],
  checkpoint2: {
    id: "lkpd4-cp2",
    prompt: "Dalam matriks keputusan, skor yang diberikan harus disertai...",
    options: [
      { key: "a", text: "Nama teman" },
      { key: "b", text: "Alasan yang jelas" },
      { key: "c", text: "Warna favorit" },
      { key: "d", text: "Tebakan saja" },
    ],
    answer: "b",
    feedbackWrong: "Setiap skor wajib punya alasan (evidence-based).",
  } satisfies Checkpoint,
};

export function getLkpdById(id: string) {
  switch (id) {
    case "lkpd-1": return LKPD_1;
    case "lkpd-2": return LKPD_2;
    case "lkpd-3": return LKPD_3;
    case "lkpd-4": return LKPD_4;
    default: return null;
  }
}
