export type InfoSource = { title: string; org: string; summary: string; url: string };
export type InfoConfig = {
  videoTitle: string;
  videoEmbed: string;
  videoNote: string;
  infographicTitle: string;
  infographicImage: string;
  infographicAlt: string;
  infographicPoints: string[];
  sources: InfoSource[];
};

export const KARTU_INFO: Record<string, InfoConfig> = {
  "lkpd-1": {
    videoTitle: "Mengenal Zat Aditif & Kode INS pada Pangan",
    videoEmbed: "https://www.youtube.com/embed/2Q8v1Qm0r8k",
    videoNote: "Video pengantar tentang cara membaca label pangan, mengenali kode INS, dan memahami fungsi zat aditif.",
    infographicTitle: "Kode INS & Golongan Zat Aditif",
    infographicImage: "/images/lkpd/lkpd1-komposisi.jpg",
    infographicAlt: "Infografis kode INS dan golongan zat aditif pada kemasan pangan",
    infographicPoints: [
      "INS (International Numbering System) adalah kode internasional untuk mengidentifikasi zat aditif pangan.",
      "Pewarna: memberi/menegaskan warna (contoh: Tartrazin INS 102, Karamel INS 150, Biru Berlian FCF INS 133).",
      "Pemanis: memberi rasa manis (contoh: Aspartam INS 951, Siklamat INS 952, Sukralosa INS 955).",
      "Pengawet: mencegah kerusakan mikroba (contoh: Natrium benzoat INS 211, Kalium sorbat INS 202).",
      "Penguat rasa/pengatur keasaman/antioksidan: contoh MSG INS 621, Asam sitrat INS 330, Asam askorbat INS 300.",
      "Selalu bandingkan fungsi, dosis aman, dan sifat alami/sintetis sebelum menilai suatu produk.",
    ],
    sources: [
      { title: "Bahaya Bahan Tambahan Pangan (BTP) Berlebih", org: "BPOM RI", summary: "Penjelasan resmi BPOM tentang jenis BTP, fungsi, dan risiko penggunaan berlebihan.", url: "https://www.pom.go.id/berita/bahaya-bahan-tambahan-pangan-btp-berlebih" },
      { title: "Pembinaan Keamanan Pangan", org: "BPOM RI", summary: "Informasi pembinaan dan pengawasan keamanan pangan olahan di Indonesia.", url: "https://www.pom.go.id/program/pembinaan-keamanan-pangan" },
      { title: "Pangan Sehat", org: "Kemenkes RI", summary: "Edukasi Kemenkes tentang memilih pangan aman, sehat, dan bergizi.", url: "https://ayosehat.kemkes.go.id/topik/pangan-sehat" },
    ],
  },
  "lkpd-2": {
    videoTitle: "Uji Keamanan Pangan & Batas Aman ADI",
    videoEmbed: "https://www.youtube.com/embed/6QkN2qf8k4U",
    videoNote: "Video pengantar uji sederhana bahan berbahaya pada pangan dan konsep batas konsumsi harian (ADI).",
    infographicTitle: "Uji Kertas Kunyit & Batas ADI (JECFA)",
    infographicImage: "/images/lkpd/lkpd2-kasus.jpg",
    infographicAlt: "Infografis uji kertas kunyit dan perhitungan ADI",
    infographicPoints: [
      "Uji kertas kunyit: warna kuning tetap = negatif boraks; berubah merah bata kecokelatan = indikasi boraks.",
      "Kontrol negatif (air murni) dan kontrol positif (boraks) penting agar hasil uji bisa dibandingkan.",
      "ADI (Acceptable Daily Intake) = batas asupan harian yang aman (mg/kg berat badan/hari).",
      "Rumus: Batas aman harian = BB (kg) × ADI. Persentase asupan = (total asupan / batas aman) × 100%.",
      "Kategori: Hijau < 80% (aman), Kuning 80–100% (waspada), Merah > 100% (melebihi batas).",
      "Keputusan kelayakan pangan harus berdasarkan bukti uji dan perhitungan, bukan rasa/warna saja.",
    ],
    sources: [
      { title: "JECFA Evaluations (Food Additives)", org: "WHO/JECFA", summary: "Basis ilmiah internasional untuk nilai ADI bahan tambahan pangan.", url: "https://apps.who.int/food-additives-contaminants-jecfa-database/" },
      { title: "Bahan Berbahaya yang Dilarang untuk Pangan", org: "BPOM RI", summary: "Informasi BPOM terkait bahan berbahaya seperti boraks/formalin pada pangan.", url: "https://www.pom.go.id/berita/waspada-bahan-berbahaya-pada-pangan" },
      { title: "Keamanan Pangan", org: "Kemenkes RI", summary: "Edukasi memilih pangan aman dan menghindari pangan terkontaminasi bahan berbahaya.", url: "https://ayosehat.kemkes.go.id/topik/keamanan-pangan" },
    ],
  },
  "lkpd-3": {
    videoTitle: "Dampak Zat Adiktif: Nikotin, Kafein, Alkohol, Narkotika",
    videoEmbed: "https://www.youtube.com/embed/8R6mL3nQ2pA",
    videoNote: "Video pengantar tentang mekanisme ketergantungan zat adiktif dan dampaknya pada tubuh.",
    infographicTitle: "Mekanisme Zat Adiktif & Aerosol Vape",
    infographicImage: "/images/lkpd/lkpd3-kasus.jpg",
    infographicAlt: "Infografis mekanisme zat adiktif dan aerosol vape",
    infographicPoints: [
      "Zat adiktif memicu sistem penghargaan otak (dopamin) sehingga menimbulkan keinginan mengulang.",
      "Nikotin (vape/rokok): adiksi cepat, gangguan pernapasan/kardiovaskular; aerosol vape bukan sekadar uap air.",
      "Kafein: dosis berlebih menyebabkan gelisah, jantung berdebar, gangguan tidur, dan gejala putus zat (sakit kepala/lemas).",
      "Alkohol & narkotika/psikotropika: merusak fungsi otak, organ, dan berisiko ketergantungan berat.",
      "Toleransi = butuh dosis lebih tinggi; putus zat = gejala saat berhenti. Keduanya tanda ketergantungan.",
      "Evaluasi klaim media sosial dengan bukti ilmiah, bukan sekadar tren.",
    ],
    sources: [
      { title: "Bahaya Rokok Elektronik (Vape)", org: "Kemenkes RI", summary: "Penjelasan Kemenkes tentang kandungan dan bahaya rokok elektronik.", url: "https://ayosehat.kemkes.go.id/bahaya-rokok-elektronik" },
      { title: "Tobacco: E-cigarettes", org: "WHO", summary: "Fakta ilmiah WHO tentang rokok elektronik dan risikonya.", url: "https://www.who.int/news-room/questions-and-answers/item/tobacco-e-cigarettes" },
      { title: "Narkotika dan Psikotropika", org: "BNN/edukasi publik", summary: "Edukasi bahaya penyalahgunaan narkotika dan zat adiktif.", url: "https://bnn.go.id/" },
    ],
  },
  "lkpd-4": {
    videoTitle: "Pengambilan Keputusan Sehat & Asertif",
    videoEmbed: "https://www.youtube.com/embed/3ZkP9mT1xYc",
    videoNote: "Video pengantar pengambilan keputusan berbasis bukti dan cara menolak ajakan berisiko secara asertif.",
    infographicTitle: "Dampak Lingkungan & Pengambilan Keputusan Asertif",
    infographicImage: "/images/lkpd/lkpd4-kasus.jpg",
    infographicAlt: "Infografis pengambilan keputusan asertif dan dampak lingkungan",
    infographicPoints: [
      "Gunakan matriks keputusan multikriteria: nilai tiap pilihan berdasarkan kriteria dan bukti, bukan ikut-ikutan.",
      "Kriteria: kesehatan diri, dampak orang lain, dampak lingkungan, nilai agama/adab, konsekuensi sosial/biaya.",
      "Setiap skor wajib disertai alasan/bukti (evidence-based), bukan tebakan.",
      "Penolakan asertif 4 langkah: sampaikan keputusan jelas, beri alasan singkat, tawarkan alternatif, teguh & sopan.",
      "Keputusan sehat mempertimbangkan dampak jangka pendek dan jangka panjang.",
      "Limbah kemasan/vape juga berdampak pada lingkungan; pilih tindakan yang bertanggung jawab.",
    ],
    sources: [
      { title: "Perilaku Hidup Bersih dan Sehat (PHBS)", org: "Kemenkes RI", summary: "Dasar perilaku sehat untuk remaja dalam kehidupan sehari-hari.", url: "https://ayosehat.kemkes.go.id/category/phbs" },
      { title: "Kesehatan Remaja", org: "Kemenkes RI", summary: "Informasi kesehatan remaja termasuk pencegahan perilaku berisiko.", url: "https://ayosehat.kemkes.go.id/kategori/usia-remaja" },
      { title: "Adolescent Health", org: "WHO", summary: "Panduan global pengambilan keputusan sehat dan perlindungan remaja.", url: "https://www.who.int/health-topics/adolescent-health" },
    ],
  },
};

export function getKartuInfoByLkpdId(id: string) {
  return KARTU_INFO[id] ?? null;
}
