import type { Metadata } from "next"

import { LoginForm } from "@/components/login-form"
import ValeScienceScene from "@/components/ui/vale-science-scene"

export const metadata: Metadata = {
  title: "Masuk | EduGuru",
  description: "Masuk ke EduGuru untuk melanjutkan belajar Biologi, Fisika, dan Kimia.",
}

export default function LoginPage() {
  return (
    <main className="relative min-h-dvh bg-[#DCE8D8]">
      {/* Mobile/tablet: animated scene as full background */}
      <div className="absolute inset-0 lg:hidden" aria-hidden="true">
        <ValeScienceScene className="absolute inset-0" />
        <div className="absolute inset-0 bg-[#F7F2E9]/38" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(247,242,233,0.18)_0%,rgba(247,242,233,0.34)_38%,rgba(247,242,233,0.72)_100%)]" />
      </div>

      <div className="relative grid min-h-dvh grid-cols-1 lg:grid-cols-2">
        {/* Desktop: painted valley scene panel */}
        <div className="hidden bg-[#F7F2E9] p-4 lg:block lg:p-5">
          <div className="relative h-full min-h-[calc(100dvh-2.5rem)] overflow-hidden rounded-3xl">
            <ValeScienceScene className="absolute inset-0" />
          </div>
        </div>

        {/* Login form */}
        <div className="flex items-center justify-center px-4 py-6 sm:px-6 sm:py-10 lg:bg-[#F7F2E9] lg:px-12">
          <div className="w-full max-w-[460px] rounded-3xl border border-white/60 bg-white/86 p-5 shadow-[0_24px_70px_-28px_rgba(32,41,56,0.35)] ring-1 ring-black/[0.03] backdrop-blur-md sm:p-7 md:p-8 lg:max-w-[440px] lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:ring-0 lg:backdrop-blur-none">
            <LoginForm />
          </div>
        </div>
      </div>
    </main>
  )
}
