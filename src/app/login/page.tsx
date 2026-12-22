import type { Metadata } from "next"
import { FlaskConical } from "lucide-react"

import { LoginForm } from "@/components/login-form"
import { ScienceLineArt } from "@/components/login/science-line-art"

export const metadata: Metadata = {
  title: "Masuk | EduGuru",
  description:
    "Masuk ke EduGuru — E-Modul PBL IPA Zat Aditif & Zat Adiktif untuk kelas VIII SMP Islam Binakheir School.",
}

const LEARNING_STEPS = [
  { number: "01", label: "Orientasi" },
  { number: "02", label: "Investigasi" },
  { number: "03", label: "Praktikum" },
  { number: "04", label: "Refleksi" },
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
        <FlaskConical className={compact ? "h-[18px] w-[18px] text-white" : "h-5 w-5 text-white"} aria-hidden="true" />
      </div>
      <div className="leading-none">
        <p className={["font-semibold tracking-[-0.01em] text-white", compact ? "text-[14px]" : "text-[15px]"].join(" ")}>
          EduGuru
        </p>
        <p className={["mt-1 font-normal text-white/75", compact ? "text-[11px]" : "text-xs"].join(" ")}>E-Modul PBL</p>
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
      <div className={["grid grid-cols-4", compact ? "gap-2" : "gap-3", dark ? "border-t border-white/15 pt-3" : ""].join(" ")}>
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
      {/* LEFT PANEL — Desktop hero */}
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
            <span className="block text-white">Zat Aditif &amp;</span>
            <span className="block text-[#F59E0B]">Zat Adiktif</span>
          </h1>

          <p className="login-fade-up mt-3 max-w-[38ch] text-sm leading-[1.6] text-white/80 xl:text-[15px]" style={{ animationDelay: "220ms" }}>
            Ruang belajar berbasis masalah yang dirancang agar kamu bisa belajar dengan tenang dan tetap fokus.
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
      <section className="flex min-h-dvh flex-col bg-[#FAF8F4] lg:h-dvh lg:overflow-hidden">
        {/* Mobile compact teal banner */}
        <div className="relative overflow-hidden bg-gradient-to-b from-[#115E59] via-[#0F766E] to-[#0F766E] px-5 py-6 text-white sm:px-8 sm:py-7 lg:hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -top-16 -right-10 h-40 w-40 rounded-full bg-white/[0.05] blur-2xl" />
            <div className="absolute bottom-0 left-0 h-24 w-24 rounded-full bg-[#3EAF9D]/10 blur-2xl" />
          </div>
          <div className="relative z-10 mx-auto w-full max-w-[520px]">
            <div className="login-fade-down" style={{ animationDelay: "20ms" }}>
              <BrandLockup compact />
            </div>
            <div className="login-fade-up mt-5 flex items-center gap-2.5" style={{ animationDelay: "70ms" }}>
              <span className="h-px w-5 bg-white/40" aria-hidden="true" />
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-white/80">E-LEARNING IPA</p>
            </div>
            <h2 className="login-fade-up mt-2 text-[1.75rem] font-bold tracking-[-0.025em] leading-[1.15] sm:text-3xl" style={{ animationDelay: "110ms" }}>
              <span className="block text-white">Zat Aditif &amp;</span>
              <span className="block text-[#F59E0B]">Zat Adiktif</span>
            </h2>
            <p className="login-fade-up mt-2 max-w-[38ch] text-[13px] leading-[1.6] text-white/80" style={{ animationDelay: "150ms" }}>
              Ruang belajar berbasis masalah yang dirancang agar kamu bisa belajar dengan tenang dan tetap fokus.
            </p>
            <LearningFlow dark compact className="mt-5" />
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col px-6 py-5 sm:px-10 sm:py-7 lg:px-12 lg:py-8 xl:py-10">
          {/* Top-right status pill */}
          <div className="login-fade-in hidden justify-end lg:flex" style={{ animationDelay: "120ms" }}>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2D9] bg-white px-3 py-1 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E]" aria-hidden="true" />
              <span className="font-mono text-[10.5px] font-medium tracking-[0.12em] text-[#6B7280] uppercase">
                EduGuru
              </span>
            </div>
          </div>

          {/* Centered card */}
          <div className="flex min-h-0 flex-1 items-center justify-center py-5 lg:py-6">
            <LoginForm />
          </div>

          {/* Footer */}
          <footer className="login-fade-up flex items-center justify-between gap-4 text-[11px] text-[#6B7280]" style={{ animationDelay: "380ms" }}>
            <span>SMP Islam Binakheir School</span>
            <span className="font-mono tracking-[0.1em] text-[#6B7280]/80">IPA • PBL</span>
          </footer>
        </div>
      </section>
    </main>
  )
}
