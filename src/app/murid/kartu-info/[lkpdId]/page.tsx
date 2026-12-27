import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, ExternalLink, FlaskConical, PlayCircle, ShieldCheck } from "lucide-react";
import { requireRole } from "@/lib/auth/server";
import { getLkpdById } from "@/lib/content/lkpd";
import { getKartuInfoByLkpdId, type InfoConfig } from "@/lib/content/kartu-info";
import { getActiveContent } from "@/lib/content/store";

export const instant = false;

function safeEmbed(url: string) {
  // Only allow https youtube embeds; fallback to about:blank.
  if (/^https:\/\/(www\.)?youtube\.com\/embed\/[A-Za-z0-9_-]+/.test(url)) return url;
  return "about:blank";
}

export default async function KartuInfoPage({ params }: { params: Promise<{ lkpdId: string }> }) {
  await requireRole(["murid"]);
  const { lkpdId } = await params;
  const lkpd = getLkpdById(lkpdId);
  const fallback = getKartuInfoByLkpdId(lkpdId);
  const active = await getActiveContent<InfoConfig>("kartu_info", lkpdId).catch(() => null);
  const info = (active?.payload as InfoConfig | undefined) ?? fallback;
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
