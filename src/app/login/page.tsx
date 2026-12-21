import type { Metadata } from "next"

import { LoginForm } from "@/components/login-form"
import ValeScienceScene from "@/components/ui/vale-science-scene"

export const metadata: Metadata = {
  title: "Masuk | EduGuru",
  description: "Masuk ke EduGuru untuk melanjutkan belajar Biologi, Fisika, dan Kimia.",
}

export default function LoginPage() {
  return (
    <main className="min-h-dvh bg-[#F7F2E9]">
      <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
        {/* Left / top: painted valley scene */}
        <div className="bg-[#F7F2E9] p-3 sm:p-4 lg:p-5">
          <div className="relative h-52 overflow-hidden rounded-3xl sm:h-64 md:h-72 lg:h-full lg:min-h-[calc(100dvh-2.5rem)]">
            <ValeScienceScene className="absolute inset-0" />
          </div>
        </div>

        {/* Right: login form */}
        <div className="flex items-center justify-center bg-[#F7F2E9] px-4 py-8 sm:px-8 sm:py-10 lg:px-12">
          <LoginForm />
        </div>
      </div>
    </main>
  )
}
