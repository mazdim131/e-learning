import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, ExternalLink, FlaskConical, PlayCircle, ShieldCheck } from "lucide-react";
import { requireRole } from "@/lib/auth/server";
import { getLkpdById } from "@/lib/content/lkpd";

export const instant = false;

type InfoSource = { title: string; org: string; summary: string; url: string };
type InfoConfig = {
  videoTitle: string;
  videoEmbed: string;
  videoNote: string;
  infographicTitle: string;
  infographicImage: string;
  infographicAlt: string;
  infographicPoints: string[];
  sources: InfoSource[];
};

const INFO: Record<string, InfoConfig> = {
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

function safeEmbed(url: string) {
  // Only allow https youtube embeds; fallback to about:blank.
  if (/^https:\/\/(www\.)?youtube\.com\/embed\/[A-Za-z0-9_-]+/.test(url)) return url;
  return "about:blank";
}

export default async function KartuInfoPage({ params }: { params: Promise<{ lkpdId: string }> }) {
  await requireRole(["murid"]);
  const { lkpdId } = await params;
  const lkpd = getLkpdById(lkpdId);
  const info = INFO[lkpdId];
  if (!lkpd || !info) notFound();

  return (
    <main className="min-h-dvh bg-[#FAF8F4] px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href={`/murid/lkpd/${lkpdId}`}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E7E2D9] bg-white px-3 py-2 text-sm font-medium text-[#374151] hover:border-[#B9D8D2] hover:text-[#0F766E]"
            >
              <ArrowLeft className="size-4" /> Kembali ke {lkpd.meta.title ? `LKPD ${lkpd.meta.order}` : "LKPD"}
            </Link>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#0F766E]">Kartu Info • LKPD {lkpd.meta.order}</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#1F2937] sm:text-3xl">{info.infographicTitle}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[#6B7280]">
              Gunakan sumber ini untuk membantu penyelidikanmu. Baca seperlunya, lalu kembali ke LKPD dan lanjutkan jawabanmu.
            </p>
          </div>
          <div className="rounded-2xl border border-[#DCEAE6] bg-[#EDF8F3] px-4 py-3 text-sm text-[#0F766E]">
            <div className="flex items-center gap-2 font-medium"><ShieldCheck className="size-4" /> Sumber belajar pendukung</div>
            <p className="mt-1 text-xs text-[#5F6B68]">Jawabanmu di LKPD tetap tersimpan saat kamu kembali.</p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          {/* Video */}
          <section className="rounded-2xl border border-[#E7E2D9] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="flex size-9 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]"><PlayCircle className="size-5" /></div>
              <div>
                <h2 className="text-base font-semibold text-[#1F2937]">Video Edukasi</h2>
                <p className="text-xs text-[#6B7280]">{info.videoTitle}</p>
              </div>
            </div>
            <div className="mt-4 overflow-hidden rounded-xl border border-[#E7E2D9] bg-[#111827] aspect-video">
              <iframe
                src={safeEmbed(info.videoEmbed)}
                title={info.videoTitle}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
            <p className="mt-3 text-sm leading-6 text-[#6B7280]">{info.videoNote}</p>
          </section>

          {/* Infografis */}
          <section className="rounded-2xl border border-[#E7E2D9] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="flex size-9 items-center justify-center rounded-xl bg-[#F59E0B]/10 text-[#D97706]"><FlaskConical className="size-5" /></div>
              <div>
                <h2 className="text-base font-semibold text-[#1F2937]">Infografis LKPD</h2>
                <p className="text-xs text-[#6B7280]">Ringkasan visual materi {lkpd.meta.title}</p>
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-[#E7E2D9] bg-[#FAF8F4]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={info.infographicImage}
                alt={info.infographicAlt}
                className="h-auto w-full object-contain bg-white"
                loading="lazy"
              />
            </div>
            <p className="mt-2 text-[11px] text-[#8A9490]">
              Jika gambar belum tampil, letakkan file infografis di <code className="rounded bg-[#F3F4F6] px-1 py-0.5">{info.infographicImage}</code>.
            </p>

            <ul className="mt-4 space-y-2">
              {info.infographicPoints.map((point, i) => (
                <li key={i} className="flex gap-2 text-sm leading-6 text-[#4B5563]">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#0F766E]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Sumber resmi */}
        <section className="mt-6 rounded-2xl border border-[#E7E2D9] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]"><BookOpen className="size-5" /></div>
            <div>
              <h2 className="text-base font-semibold text-[#1F2937]">Sumber Resmi</h2>
              <p className="text-xs text-[#6B7280]">Referensi terpercaya untuk memperkuat bukti penyelidikanmu.</p>
            </div>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {info.sources.map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="group rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] p-4 transition hover:border-[#B9D8D2] hover:bg-white"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0F766E]">{s.org}</p>
                <p className="mt-2 text-sm font-semibold leading-5 text-[#1F2937] group-hover:text-[#0F766E]">{s.title}</p>
                <p className="mt-2 text-sm leading-6 text-[#6B7280]">{s.summary}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#0F766E]">
                  Buka sumber <ExternalLink className="size-3.5" />
                </span>
              </a>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
