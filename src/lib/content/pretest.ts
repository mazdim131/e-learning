export type PretestQuestion = {
  code: string;
  indikator: string;
  level: string;
  prompt: string;
  table?: { headers: string[]; rows: string[][] };
};

export type PretestForm = {
  id: "A" | "B";
  title: string;
  questions: PretestQuestion[];
};

export const PRETEST_A: PretestForm = {
  id: "A",
  title: "Pretest Bentuk A — Tes Berpikir Kritis (Ennis)",
  questions: [
    { code: "A1", indikator: "Elementary Clarification", level: "C4", prompt: "Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!" },
    { code: "A2", indikator: "Elementary Clarification", level: "C4", prompt: "Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!" },
    { code: "A3", indikator: "Elementary Clarification", level: "C4", prompt: "Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!" },
    { code: "A4", indikator: "Basic Support", level: "C4", prompt: "Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!" },
    { code: "A5", indikator: "Basic Support", level: "C4", prompt: "Perhatikan tabel di bawah. Jika seorang murid kelas IX memiliki berat badan 40 kg dan mengonsumsi 2 kemasan Produk X dalam sehari, evaluasilah apakah konsumsinya masih dalam batas aman ADI dan jelaskan alasan ilmiahmu!", table: { headers: ["Sampel Produk", "Kandungan Utama", "Kadar per Kemasan", "Batas ADI / Anjuran"], rows: [["Produk X", "Natrium Benzoat (INS 211)", "180 mg", "5 mg/kg BB/hari"], ["Produk Y", "Pemanis Siklamat (INS 952)", "350 mg", "11 mg/kg BB/hari"]] } },
    { code: "A6", indikator: "Basic Support", level: "C4", prompt: "Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!" },
    { code: "A7", indikator: "Inference", level: "C4", prompt: "Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!" },
    { code: "A8", indikator: "Inference", level: "C4/C5", prompt: "Berdasarkan tabel perbandingan kadar zat aditif (tabel sama seperti konteks A5), tariklah kesimpulan mengenai risiko kesehatan jangka panjang jika Produk Y dikonsumsi rutin oleh remaja dengan berat badan 35 kg!", table: { headers: ["Sampel Produk", "Kandungan Utama", "Kadar per Kemasan", "Batas ADI / Anjuran"], rows: [["Produk X", "Natrium Benzoat (INS 211)", "180 mg", "5 mg/kg BB/hari"], ["Produk Y", "Pemanis Siklamat (INS 952)", "350 mg", "11 mg/kg BB/hari"]] } },
    { code: "A9", indikator: "Inference", level: "C5", prompt: "Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!" },
    { code: "A10", indikator: "Advanced Clarification", level: "C5", prompt: "Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!" },
    { code: "A11", indikator: "Advanced Clarification", level: "C5", prompt: "Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!" },
    { code: "A12", indikator: "Advanced Clarification", level: "C5", prompt: "Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!" },
    { code: "A13", indikator: "Strategy and Tactics", level: "C5", prompt: "Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!" },
    { code: "A14", indikator: "Strategy and Tactics", level: "C6", prompt: "Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!" },
    { code: "A15", indikator: "Strategy and Tactics", level: "C6", prompt: "Analisislah klaim iklan minuman kemasan atau produk adiktif berikut berdasarkan bukti ilmiah zat aditif dan adiktif!" },
  ],
};

export const PRETEST_B: PretestForm = {
  id: "B",
  title: "Pretest Bentuk B — Tes Berpikir Kritis (Ennis)",
  questions: [
    { code: "B1", indikator: "Elementary Clarification", level: "C4", prompt: "Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!" },
    { code: "B2", indikator: "Elementary Clarification", level: "C4", prompt: "Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!" },
    { code: "B3", indikator: "Elementary Clarification", level: "C4", prompt: "Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!" },
    { code: "B4", indikator: "Basic Support", level: "C4", prompt: "Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!" },
    { code: "B5", indikator: "Basic Support", level: "C4", prompt: "Perhatikan tabel hasil pengujian Sampel P dan Q. Evaluasilah kelayakan konsumsi kedua sampel tersebut bagi murid SMP kelas IX berdasarkan prinsip uji kunyit dan regulasi label!", table: { headers: ["Jenis Sampel", "Uji Kertas Kunyit", "Kadar Kafein / Zat", "Keterangan Label"], rows: [["Sampel P", "Merah bata kecokelatan", "-", "Tanpa izin edar BPOM"], ["Sampel Q", "Kuning tetap", "Kafein 95 mg/kaleng", "Tidak dianjurkan <18 th"]] } },
    { code: "B6", indikator: "Basic Support", level: "C4", prompt: "Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!" },
    { code: "B7", indikator: "Inference", level: "C4", prompt: "Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!" },
    { code: "B8", indikator: "Inference", level: "C4/C5", prompt: "Berdasarkan data Sampel P dan Q pada tabel (konteks B5), simpulkan dampak fisiologis yang mungkin muncul apabila kedua produk tersebut dikonsumsi secara bersamaan!", table: { headers: ["Jenis Sampel", "Uji Kertas Kunyit", "Kadar Kafein / Zat", "Keterangan Label"], rows: [["Sampel P", "Merah bata kecokelatan", "-", "Tanpa izin edar BPOM"], ["Sampel Q", "Kuning tetap", "Kafein 95 mg/kaleng", "Tidak dianjurkan <18 th"]] } },
    { code: "B9", indikator: "Inference", level: "C5", prompt: "Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!" },
    { code: "B10", indikator: "Advanced Clarification", level: "C5", prompt: "Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!" },
    { code: "B11", indikator: "Advanced Clarification", level: "C5", prompt: "Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!" },
    { code: "B12", indikator: "Advanced Clarification", level: "C5", prompt: "Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!" },
    { code: "B13", indikator: "Strategy and Tactics", level: "C5", prompt: "Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!" },
    { code: "B14", indikator: "Strategy and Tactics", level: "C6", prompt: "Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!" },
    { code: "B15", indikator: "Strategy and Tactics", level: "C6", prompt: "Evaluasilah argumen dan dampak penggunaan zat aditif sintetis atau rokok elektrik (nikotin) pada kasus remaja berikut!" },
  ],
};
