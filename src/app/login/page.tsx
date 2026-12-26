import type { Metadata } from "next"
import { FlaskConical } from "lucide-react"

import { LoginForm } from "@/components/login-form"
import { ScienceLineArt } from "@/components/login/science-line-art"

export const metadata: Metadata = {
  title: "Masuk | Calm Focus Lab",
  description:
    "Masuk ke Calm Focus Lab â€” E-Modul PBL IPA Zat Aditif & Zat Adiktif untuk kelas VIII SMP Islam Binakheir School.",
}

const LEARNING_STEPS = [
  { number: "01", label: "Masalah" },
  { number: "02", label: "Rencana" },
  { number: "03", label: "Selidiki" },
  { number: "04", label: "Sajikan" },
] as const

function BrandLockup({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={[
          "flex items-center justify-center rounded-xl border border-white/20 bg-white/10",
          compact ? "h-9 w-9" : "h-10 w-10",
        ].join(" ")}
      >
        {/* <FlaskConical className={compact ? "h-[18px] w-[18px] text-white" : "h-5 w-5 text-white"} aria-hidden="true" /> */}
        {/* <Image
          src="/logo.png"
          alt="Logo SMP Islam Binakheir"
          width={40}
          height={40}
          priority
          className="h-10 w-10 rounded-xl object-contain"
        /> */}
      </div>
      <div className="leading-none">
        <p className={["font-semibold tracking-[-0.01em] text-white", compact ? "text-[14px]" : "text-[15px]"].join(" ")}>
          E-modul IPA
        </p>
        <p className={["mt-1 font-normal text-white/75", compact ? "text-[11px]" : "text-xs"].join(" ")}>Platform Pembelajaran Digital</p>
      </div>
    </div>
  )
}

function LearningFlow({
  dark = false,
  compact = false,
  className = "",
}: {
  dark?: boolean
  compact?: boolean
  className?: string
}) {
  return (
    <div className={className}>
      <p
        className={[
          "font-mono uppercase tracking-[0.18em]",
          compact ? "text-[9px]" : "text-[10px]",
          dark ? "text-white/75" : "text-[#6B7280]",
          compact ? "mb-2.5" : "mb-3",
        ].join(" ")}
      >
        ALUR PEMBELAJARAN
      </p>
      <div
        className={[
          "grid",
          compact ? "grid-cols-2 gap-x-3 gap-y-2.5 sm:grid-cols-4 sm:gap-2" : "grid-cols-4 gap-3",
          dark ? "border-t border-white/15 pt-3" : "",
        ].join(" ")}
      >
        {LEARNING_STEPS.map((step, index) => (
          <div key={step.number} className="login-fade-up" style={{ animationDelay: `${420 + index * 70}ms` }}>
            <div
              className={[
                "flex items-center justify-center rounded-full bg-[#F59E0B] font-mono font-bold text-[#1F2937]",
                compact ? "mb-1 h-5 w-5 text-[10px]" : "mb-1.5 h-6 w-6 text-[11px]",
              ].join(" ")}
            >
              {step.number}
            </div>
            <p className={["font-medium", compact ? "text-[11px] leading-tight" : "text-xs", dark ? "text-white" : "text-[#1F2937]"].join(" ")}>
              {step.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh grid-cols-1 bg-[#FAF8F4] lg:h-dvh lg:grid-cols-2 lg:overflow-hidden">
      {/* LEFT PANEL â€” Desktop hero */}
      <section className="relative hidden overflow-hidden bg-gradient-to-b from-[#115E59] via-[#0F766E] to-[#0F766E] p-8 text-white lg:flex lg:h-dvh lg:flex-col lg:justify-between lg:p-8 xl:p-10">
        {/* subtle ambient shapes */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-white/[0.04] blur-3xl" />
          <div className="absolute bottom-24 -left-16 h-64 w-64 rounded-full bg-[#3EAF9D]/[0.10] blur-3xl" />
          <div className="absolute top-[22%] left-10 h-20 w-px bg-white/10" />
        </div>

        <div className="relative z-10 login-fade-up" style={{ animationDelay: "40ms" }}>
          <BrandLockup />
        </div>

        <div className="relative z-10 my-4 min-h-0 max-w-xl xl:my-6">
          <div className="login-fade-up flex items-center gap-3" style={{ animationDelay: "100ms" }}>
            <span className="h-px w-6 bg-white/40" aria-hidden="true" />
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-white/80">
              E-LEARNING IPA
            </p>
          </div>

          <h1 className="login-fade-up mt-3 text-4xl font-bold tracking-[-0.025em] leading-[1.12] xl:text-[52px]" style={{ animationDelay: "160ms" }}>
            <span className="block text-white">Zat <span className="block text-[#F59E0B]">Adiktif</span></span>
          </h1>

          <p className="login-fade-up mt-3 max-w-[38ch] text-sm leading-[1.6] text-white/80 xl:text-[15px]" style={{ animationDelay: "220ms" }}>
            Ruang belajar berbasis Distraction Aware yang dirancang agar kamu bisa belajar dengan tenang dan tetap fokus.
          </p>

          <div className="login-fade-up mt-4 xl:mt-6" style={{ animationDelay: "300ms" }}>
            <ScienceLineArt className="max-w-[320px] lg:max-w-[340px] xl:max-w-[400px]" />
          </div>
        </div>

        <div className="relative z-10 w-full">
          <LearningFlow dark className="w-full" />
        </div>
      </section>

      {/* RIGHT PANEL / Mobile wrapper */}
      <section className="relative flex min-h-dvh flex-col overflow-hidden bg-[#FAF8F4] lg:h-dvh lg:overflow-hidden">
        {/* Mobile decorative science ornaments */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 lg:hidden">
          <div className="absolute -top-20 -right-16 h-56 w-56 rounded-full bg-[#CCFBF1]/50 blur-3xl" />
          <div className="absolute top-24 -left-14 h-40 w-40 rounded-full bg-[#FDE68A]/25 blur-3xl" />
          <div className="absolute bottom-16 right-2 h-44 w-44 rounded-full bg-[#99F6E4]/25 blur-3xl" />
          {/* molecules / sparkles */}
          <svg className="absolute top-8 right-5 h-24 w-24 text-[#0F766E]/[0.10]" viewBox="0 0 96 96" fill="none">
            <polygon points="48,10 74,25 74,55 48,70 22,55 22,25" stroke="currentColor" strokeWidth="1.5" />
            <polygon points="48,24 60,31 60,49 48,56 36,49 36,31" stroke="currentColor" strokeWidth="1" opacity="0.7" />
            <circle cx="48" cy="10" r="3" fill="#F59E0B" fillOpacity="0.45" />
            <circle cx="74" cy="25" r="3" fill="#0F766E" fillOpacity="0.25" />
            <circle cx="74" cy="55" r="3" fill="#0F766E" fillOpacity="0.25" />
            <circle cx="48" cy="70" r="3" fill="#F59E0B" fillOpacity="0.45" />
            <circle cx="22" cy="55" r="3" fill="#0F766E" fillOpacity="0.25" />
            <circle cx="22" cy="25" r="3" fill="#0F766E" fillOpacity="0.25" />
          </svg>
          <svg className="absolute bottom-24 left-4 h-20 w-20 text-[#0F766E]/[0.10]" viewBox="0 0 80 80" fill="none">
            <polygon points="40,8 64,22 64,50 40,64 16,50 16,22" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="40" cy="8" r="2.8" fill="#0F766E" fillOpacity="0.25" />
            <circle cx="64" cy="22" r="2.8" fill="#F59E0B" fillOpacity="0.4" />
            <circle cx="64" cy="50" r="2.8" fill="#0F766E" fillOpacity="0.25" />
            <circle cx="40" cy="64" r="2.8" fill="#0F766E" fillOpacity="0.25" />
            <circle cx="16" cy="50" r="2.8" fill="#F59E0B" fillOpacity="0.4" />
            <circle cx="16" cy="22" r="2.8" fill="#0F766E" fillOpacity="0.25" />
          </svg>
          {/* bubbles */}
          <div className="absolute top-28 left-8 h-3 w-3 rounded-full border border-[#0F766E]/20 bg-[#99F6E4]/20" />
          <div className="absolute top-40 right-10 h-2 w-2 rounded-full bg-[#F59E0B]/25" />
          <div className="absolute bottom-40 right-8 h-4 w-4 rounded-full border border-[#0F766E]/15 bg-white/40" />
          <div className="absolute bottom-52 left-10 h-2.5 w-2.5 rounded-full bg-[#0F766E]/10" />
          {/* sparkles */}
          <svg className="absolute top-20 left-6 h-5 w-5 text-[#F59E0B]/40" viewBox="0 0 20 20" fill="none">
            <path d="M10 2V18M2 10H18" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          <svg className="absolute bottom-32 right-14 h-4 w-4 text-[#0F766E]/25" viewBox="0 0 20 20" fill="none">
            <path d="M10 2V18M2 10H18" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          <svg className="absolute top-44 right-[22%] h-3.5 w-3.5 text-[#F59E0B]/35" viewBox="0 0 20 20" fill="none">
            <path d="M10 2V18M2 10H18" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          {/* dotted path */}
          <svg className="absolute left-1/2 top-14 h-10 w-28 -translate-x-1/2 text-[#0F766E]/[0.12]" viewBox="0 0 120 40" fill="none">
            <path d="M2 20C20 8 35 32 58 20C80 8 96 30 118 18" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 5" strokeLinecap="round" />
            <circle cx="58" cy="20" r="3" fill="#F59E0B" fillOpacity="0.35" />
          </svg>
        </div>

        <div className="relative z-10 flex min-h-0 flex-1 flex-col px-5 py-5 sm:px-8 sm:py-7 lg:px-12 lg:py-8 xl:py-10">
          {/* Top-right status pill */}
          <div className="login-fade-in hidden justify-end lg:flex" style={{ animationDelay: "120ms" }}>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2D9] bg-white px-3 py-1 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E]" aria-hidden="true" />
              <span className="font-mono text-[10.5px] font-medium tracking-[0.12em] text-[#6B7280] uppercase">
                Dikembangkan oleh <strong>Winda Ismi, S.Pd.</strong>
              </span>
            </div>
          </div>

          {/* Mobile brand header (no left panel on mobile) */}
          <div className="login-fade-down mb-2 flex flex-col items-center pt-2 text-center lg:hidden" style={{ animationDelay: "20ms" }}>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#CCFBF1] bg-[#F0FDFA] shadow-[0_8px_20px_-12px_rgba(15,118,110,0.35)]">
              <FlaskConical className="h-5 w-5 text-[#0F766E]" aria-hidden="true" />
            </div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#6B7280]">E-LEARNING IPA</p>
            <div className="mt-2 text-[1.7rem] font-bold tracking-[-0.025em] leading-[1.15] sm:text-3xl">
              <span className="block text-[#1F2937]">Zat Adiktif</span>
            </div>
            <p className="mt-2 max-w-[30ch] text-[12px] leading-relaxed text-[#6B7280]">
              Belajar IPA dengan tenang, fokus, dan bermakna.
            </p>
          </div>

          {/* Centered card */}
          <div className="flex min-h-0 flex-1 items-center justify-center py-4 sm:py-5 lg:py-6">
            <LoginForm />
          </div>

          {/* Footer */}
          <footer className="login-fade-up flex flex-col gap-1 text-[11px] text-[#6B7280] sm:flex-row sm:items-center sm:justify-between sm:gap-4" style={{ animationDelay: "380ms" }}>
            {/* <span>SMP Islam Binakheir School</span> */}
          </footer>
        </div>
      </section>
    </main>
  )
}



