import Link from "next/link";
import { BookOpen, CheckCircle2, ClipboardList, FlaskConical, GraduationCap } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";
import { MuridLogoutButton } from "@/components/murid/logout-button";

export const instant = false;

type ModuleResource = {
  id: string;
  title: string;
  kind: string;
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

type AssessmentRow = {
  id: string;
  title: string;
  type: string;
  phase: string | null;
  status: string;
  done: boolean;
  score: number | null;
  questionCount: number;
};

function pct(done: number, total: number) {
  if (total <= 0) return 0;
  return Math.round((done / total) * 100);
}

export default async function MuridDashboardPage() {
  const user = await requireRole(["murid"]);

  let modules: ModuleRow[] = [];
  let tugas: AssessmentRow[] = [];
  let praktikum: AssessmentRow[] = [];
  let dbError: string | null = null;

  try {
    const [moduleRows, assessmentRows] = await Promise.all([
      prisma.module.findMany({
        where: { status: "published" },
        include: {
          _count: { select: { resources: true } },
          resources: { orderBy: { createdAt: "desc" }, select: { id: true, title: true, kind: true, storagePath: true, metadata: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.assessment.findMany({
        where: { status: "published" },
        select: {
          id: true,
          type: true,
          phase: true,
          status: true,
          module: { select: { title: true } },
          _count: { select: { items: true } },
          attempts: {
            where: { studentId: user.id },
            select: { totalScore: true, submittedAt: true },
            take: 1,
          },
        },
        orderBy: { id: "desc" },
      }),
    ]);

    modules = moduleRows.map((m) => ({
      id: m.id.toString(),
      title: m.title,
      description: m.description,
      status: m.status,
      resourceCount: m._count.resources,
      resources: m.resources.map((r) => {
        const meta = (r.metadata && typeof r.metadata === "object" && !Array.isArray(r.metadata)) ? (r.metadata as Record<string, unknown>) : null;
        return {
          id: r.id.toString(),
          title: r.title ?? "Materi",
          kind: r.kind ?? "file",
          storagePath: r.storagePath,
          content: typeof meta?.content === "string" ? meta.content : null,
        };
      }),
    }));

    for (const a of assessmentRows) {
      const attempt = a.attempts[0];
      const row: AssessmentRow = {
        id: a.id.toString(),
        title: a.module.title,
        type: a.type ?? "tugas",
        phase: a.phase,
        status: a.status,
        done: !!attempt?.submittedAt,
        score: attempt?.totalScore != null ? Number(attempt.totalScore) : null,
        questionCount: a._count.items,
      };
      if ((a.type ?? "").toLowerCase() === "praktikum") {
        praktikum.push(row);
      } else {
        // tugas/kuis/pretest/posttest/others shown under Tugas
        tugas.push(row);
      }
    }
  } catch {
    dbError = "Gagal memuat data dari database. Coba muat ulang halaman.";
  }

  const totalItems = tugas.length + praktikum.length;
  const doneItems = tugas.filter((t) => t.done).length + praktikum.filter((p) => p.done).length;
  const progressPct = pct(doneItems, totalItems);

  const modulSelesai = modules.filter((m) => m.status === "published").length; // published as available

  return (
    <main className="min-h-dvh bg-[#F7F2E9] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            {/* <p className="text-sm font-medium text-[#1B6463]">Area Murid</p> */}
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#202938] sm:text-3xl">
              Halo, {user.fullName}
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#737A80]">
              Akses modul belajar, tugas, praktikum, dan pantau progres belajarmu.
            </p>
          </div>
          <MuridLogoutButton />
        </div>

        {dbError ? (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {dbError}
          </div>
        ) : null}

        {/* 3 indikator */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#E5DCD3] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[#316DE1]/10 text-[#316DE1]">
                <BookOpen className="size-5" />
              </div>
              <span className="rounded-full bg-[#F3EFE6] px-2.5 py-1 text-[11px] font-semibold text-[#6B7280]">
                {modules.length} modul
              </span>
            </div>
            <p className="mt-4 font-medium text-[#202938]">Modul Belajar</p>
            <p className="mt-1 text-sm text-[#737A80]">
              {modulSelesai} modul tersedia (published) dari {modules.length} total modul.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5DCD3] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[#D4820C]/10 text-[#D4820C]">
                <ClipboardList className="size-5" />
              </div>
              <span className="rounded-full bg-[#F3EFE6] px-2.5 py-1 text-[11px] font-semibold text-[#6B7280]">
                {tugas.length} tugas
              </span>
            </div>
            <p className="mt-4 font-medium text-[#202938]">Tugas</p>
            <p className="mt-1 text-sm text-[#737A80]">
              {tugas.filter((t) => t.done).length} dari {tugas.length} tugas sudah dikerjakan.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5DCD3] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[#1F994D]/10 text-[#1F994D]">
                <FlaskConical className="size-5" />
              </div>
              <span className="rounded-full bg-[#F3EFE6] px-2.5 py-1 text-[11px] font-semibold text-[#6B7280]">
                {praktikum.length} praktikum
              </span>
            </div>
            <p className="mt-4 font-medium text-[#202938]">Praktikum</p>
            <p className="mt-1 text-sm text-[#737A80]">
              {praktikum.filter((p) => p.done).length} dari {praktikum.length} praktikum sudah dikerjakan.
            </p>
          </div>
        </div>

        {/* Progres */}
        <div className="mt-6 rounded-2xl border border-[#E5DCD3] bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[#1B6463]/10 text-[#1B6463]">
                <GraduationCap className="size-5" />
              </div>
              <div>
                <p className="font-medium text-[#202938]">Progres Saya</p>
                <p className="mt-1 text-sm text-[#737A80]">
                  {doneItems} dari {totalItems} tugas/praktikum selesai.
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-semibold text-[#1B6463]">{progressPct}%</p>
              <p className="text-xs text-[#737A80]">Progress keseluruhan</p>
            </div>
          </div>
          <div className="mt-4 h-2.5 rounded-full bg-[#ECE7DE]">
            <div
              className="h-2.5 rounded-full bg-[#1B6463] transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {/* Modul list */}
          <section className="rounded-2xl border border-[#E5DCD3] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#202938]">Modul Belajar</h2>
              <span className="text-xs text-[#737A80]">{modules.length} item</span>
            </div>
            <div className="mt-4 space-y-3">
              {modules.length === 0 ? (
                <p className="text-sm text-[#737A80]">Belum ada modul yang tersedia.</p>
              ) : (
                modules.map((m) => (
                  <div key={m.id} className="rounded-xl border border-[#EFEAE2] bg-[#FAF8F4] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-[#202938]">{m.title}</p>
                        {m.description ? (
                          <p className="mt-1 text-sm text-[#737A80] line-clamp-2">{m.description}</p>
                        ) : null}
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
                                <p className="truncate text-sm text-[#1F2937]">{r.title}</p>
                                <p className="text-[11px] text-[#8A9490] uppercase">{r.kind}</p>
                              </div>
                              {r.storagePath ? (
                                <a href={r.storagePath} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#316DE1] hover:bg-blue-50">
                                  Buka
                                </a>
                              ) : null}
                            </div>
                            {r.kind === "text" && r.content ? (
                              <p className="mt-2 whitespace-pre-wrap text-sm text-[#4B5563]">{r.content}</p>
                            ) : null}
                            {!r.storagePath && !(r.kind === "text" && r.content) ? (
                              <p className="mt-1 text-[11px] text-[#8A9490]">Tidak ada file/link</p>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Tugas & Praktikum list */}
          <section className="rounded-2xl border border-[#E5DCD3] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#202938]">Tugas & Praktikum</h2>
              <span className="text-xs text-[#737A80]">{totalItems} item</span>
            </div>
            <div className="mt-4 space-y-3">
              {totalItems === 0 ? (
                <p className="text-sm text-[#737A80]">Belum ada tugas atau praktikum.</p>
              ) : (
                [...tugas, ...praktikum].map((item) => {
                  const canOpen = item.status === "published";
                  const inner = (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#EFEAE2] bg-[#FAF8F4] p-4 transition-colors hover:bg-[#F7F2E9]">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-[#202938]">{item.title}</p>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.type === "praktikum" ? "bg-[#FFF8E8] text-[#B7791F]" : "bg-[#EEF4FF] text-[#316DE1]"}`}>
                            {item.type}
                          </span>
                          {item.questionCount > 0 ? (
                            <span className="rounded-full bg-white border border-[#E7E2D9] px-2 py-0.5 text-[10px] font-medium text-[#6B7280]">
                              {item.questionCount} soal
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-xs text-[#737A80]">
                          {item.phase ?? "-"} · {item.status}
                          {item.score != null ? ` · Nilai: ${item.score}` : ""}
                        </p>
                      </div>
                      <div className="shrink-0">
                        {item.done ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF8EF] px-2.5 py-1 text-[11px] font-semibold text-[#1F994D]">
                            <CheckCircle2 className="size-3.5" /> Selesai
                          </span>
                        ) : canOpen ? (
                          <span className="inline-flex rounded-full bg-[#316DE1]/10 px-2.5 py-1 text-[11px] font-semibold text-[#316DE1]">
                            Kerjakan
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-[#F3EFE6] px-2.5 py-1 text-[11px] font-semibold text-[#6B7280]">
                            {item.status === "draft" ? "Belum dibuka" : "Ditutup"}
                          </span>
                        )}
                      </div>
                    </div>
                  );

                  return canOpen ? (
                    <Link key={item.id} href={`/murid/asesmen/${item.id}`} className="block">
                      {inner}
                    </Link>
                  ) : (
                    <div key={item.id}>{inner}</div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        <p className="mt-6 text-xs text-[#8A9490]">
        </p>
      </div>
    </main>
  );
}
