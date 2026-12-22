import Link from "next/link";
import { BookOpen, GraduationCap, ArrowRight, ShieldCheck, FileText } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";
import { MuridLogoutButton } from "@/components/murid/logout-button";
import { LKPD_LIST } from "@/lib/content/lkpd";
import { getSessionControlsAction } from "@/app/guru/kelas/session-actions";

export const instant = false;

type ModuleResource = {
  id: string;
  title: string | null;
  kind: string | null;
  storagePath: string | null;
  content: string | null;
};

type ModuleRow = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  resourceCount: number;
  resources: ModuleResource[];
};

export default async function MuridDashboardPage() {
  const user = await requireRole(["murid"]);

  let modules: ModuleRow[] = [];
  let dbError: string | null = null;
  let sessionControls: { id: string; isOpen: boolean }[] = [];

  try {
    const [moduleRows, controls] = await Promise.all([
      prisma.module.findMany({
        where: { status: "published" },
        include: {
          _count: { select: { resources: true } },
          resources: { orderBy: { createdAt: "desc" }, select: { id: true, title: true, kind: true, storagePath: true, metadata: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      getSessionControlsAction().catch(() => [] as { id: string; isOpen: boolean }[]),
    ]);
    sessionControls = controls as { id: string; isOpen: boolean }[];

    modules = moduleRows.map((m) => ({
      id: m.id.toString(),
      title: m.title,
      description: m.description,
      status: m.status,
      resourceCount: m._count.resources,
      resources: m.resources.map((r) => ({
        id: r.id.toString(),
        title: r.title,
        kind: r.kind,
        storagePath: r.storagePath,
        content: typeof (r.metadata as { content?: unknown } | null)?.content === "string" ? ((r.metadata as { content?: string }).content ?? null) : null,
      })),
    }));
  } catch {
    dbError = "Koneksi database bermasalah. Materi belum bisa dimuat.";
  }

  const controlMap = new Map(sessionControls.map((s) => [s.id, !!s.isOpen]));
  const visibleLkpds = LKPD_LIST.filter((lkpd) => (controlMap.has(lkpd.id) ? controlMap.get(lkpd.id) : true));
  const showPretest = controlMap.has("pretest") ? !!controlMap.get("pretest") : true;
  const showPosttest = controlMap.has("posttest") ? !!controlMap.get("posttest") : false;

  return (
    <main className="min-h-dvh bg-[#F7F2E9] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#1B6463]">Area Siswa</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#202938] sm:text-3xl">Halo, {user.fullName}</h1>
            <p className="mt-2 text-sm leading-6 text-[#737A80]">Baca materi, kerjakan LKPD interaktif, dan lanjutkan pretest/posttest sesuai arahan guru.</p>
          </div>
          <MuridLogoutButton />
        </div>

        {dbError ? <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{dbError}</div> : null}

        {/* LKPD Interaktif (migrasi dari referensi emodul-ipa) */}
        <section className="mt-6 rounded-2xl border border-[#E5DCD3] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#202938]">LKPD Interaktif</h2>
              <p className="mt-1 text-sm text-[#737A80]">Mode 1 layar = 1 tugas, ada timer, checkpoint fokus, dan auto-save.</p>
            </div>
            <span className="rounded-full bg-[#EDF8F3] px-3 py-1 text-xs font-semibold text-[#1B6463]">Tanpa Skor</span>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {visibleLkpds.length === 0 ? (
              <div className="md:col-span-2 xl:col-span-4 rounded-2xl border border-dashed border-[#D8D2C9] bg-white px-6 py-8 text-center text-sm text-[#6B7280]">
                Belum ada sesi LKPD yang dibuka oleh guru.
              </div>
            ) : visibleLkpds.map((lkpd) => (
              <Link key={lkpd.id} href={`/murid/lkpd/${lkpd.id}`} className="group rounded-2xl border border-[#E5DCD3] bg-[#FAF8F4] p-4 transition hover:border-[#B9D8D2] hover:bg-white">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-[#1B6463]/10 text-[#1B6463]">
                    <GraduationCap className="size-5" />
                  </div>
                  <span className="rounded-full bg-white px-2 py-1 text-[10px] font-semibold text-[#6B7280] border border-[#E7E2D9]">LKPD</span>
                </div>
                <p className="mt-4 text-xs font-semibold tracking-wide text-[#8A7A66]">{lkpd.title}</p>
                <h3 className="mt-1 text-sm font-semibold text-[#202938] leading-5">{lkpd.subtitle}</h3>
                <div className="mt-4 flex items-center justify-between text-xs text-[#737A80]">
                  <span>{lkpd.duration}</span>
                  <span className="inline-flex items-center gap-1 font-medium text-[#1B6463]">Mulai <ArrowRight className="size-3.5" /></span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Pretest + info */}
        <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          {(showPretest || showPosttest) ? (
          <Link href="/murid/pretest" className="group rounded-2xl border border-[#E5DCD3] bg-white p-5 shadow-sm transition hover:border-[#B9D8D2]">
            <div className="flex items-start gap-4">
              <div className="flex size-11 items-center justify-center rounded-xl bg-[#D4820C]/10 text-[#D4820C]">
                <FileText className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-[#202938]">{showPretest && showPosttest ? "Pretest & Posttest Berpikir Kritis (Ennis)" : showPosttest ? "Posttest Berpikir Kritis (Ennis)" : "Pretest Berpikir Kritis (Ennis)"}</p>
                  <span className="rounded-full bg-[#FFF8E8] px-2 py-0.5 text-[10px] font-semibold text-[#B7791F]">15 soal</span>
                </div>
                <p className="mt-1 text-sm text-[#737A80]">{showPretest && showPosttest ? "Bentuk A (Pretest) & Bentuk B (Posttest), 5 indikator Ennis, rubrik 0–4 (maks. 60)." : showPosttest ? "Bentuk B (Posttest), 5 indikator Ennis, rubrik 0–4 (maks. 60)." : "Bentuk A (Pretest), 5 indikator Ennis, rubrik 0–4 (maks. 60)."}</p>
                <p className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-[#1B6463]">Buka tes <ArrowRight className="size-4" /></p>
              </div>
            </div>
          </Link>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#D8D2C9] bg-white p-5 text-sm text-[#6B7280] flex items-center">Pretest/Posttest belum dibuka oleh guru.</div>
          )}

          <div className="rounded-2xl border border-[#E5DCD3] bg-[#EDF8F3] p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 size-5 text-[#1B6463]" />
              <div>
                <p className="font-semibold text-[#202938]">Privasi & Kenyamanan</p>
                <p className="mt-1 text-sm text-[#5B6B66]">LKPD tidak dinilai. Refleksi fokus hanya untuk bantu kamu sadar cara belajar, bukan untuk nilai.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Materi Belajar */}
        <div className="mt-6">
          <section className="rounded-2xl border border-[#E5DCD3] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#202938]">Materi Belajar (Upload Guru)</h2>
              <span className="text-xs text-[#737A80]">{modules.length} item</span>
            </div>
            <div className="mt-4 space-y-3">
              {modules.length === 0 ? (
                <p className="text-sm text-[#737A80]">Belum ada materi yang diunggah guru.</p>
              ) : (
                modules.map((m) => (
                  <div key={m.id} className="rounded-xl border border-[#EFEAE2] bg-[#FAF8F4] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-[#202938]">{m.title}</p>
                        {m.description ? <p className="mt-1 text-sm text-[#737A80] line-clamp-2">{m.description}</p> : null}
                        <p className="mt-2 text-xs text-[#8A9490]">{m.resourceCount} materi</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${m.status === "published" ? "bg-[#EAF8EF] text-[#1F994D]" : "bg-[#F3EFE6] text-[#6B7280]"}`}>
                        {m.status === "published" ? "Tersedia" : m.status}
                      </span>
                    </div>
                    {m.resources.length > 0 ? (
                      <div className="mt-3 space-y-2 border-t border-[#E7E2D9] pt-3">
                        {m.resources.map((r) => (
                          <div key={r.id} className="rounded-lg bg-white px-3 py-2 border border-[#EFEAE2]">
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-sm text-[#1F2937]">{r.title ?? "Materi"}</p>
                                <p className="text-[11px] text-[#8A9490] uppercase">{r.kind ?? "file"}</p>
                              </div>
                              {r.storagePath ? (
                                <a href={r.storagePath} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#316DE1] hover:bg-blue-50">Buka</a>
                              ) : null}
                            </div>
                            {r.kind === "text" && r.content ? <p className="mt-2 whitespace-pre-wrap text-sm text-[#4B5563]">{r.content}</p> : null}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
