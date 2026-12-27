"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { useRouter } from "next/navigation"
import { ArrowRight, Eye, EyeOff, LoaderCircle, Lock, ShieldCheck, User } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type FormErrors = {
  id?: string
  pin?: string
  form?: string
}

export function LoginForm({ className }: { className?: string }) {
  const router = useRouter()
  const [userId, setUserId] = React.useState("")
  const [pin, setPin] = React.useState("")
  const [showPin, setShowPin] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [status, setStatus] = React.useState<string | null>(null)
  const [popup, setPopup] = React.useState<{ title: string; message: string; tone: "success" | "danger" } | null>(null)

  const validate = () => {
    const next: FormErrors = {}
    const trimmedId = userId.trim()

    if (!trimmedId) {
      next.id = "ID pengguna wajib diisi."
    }

    if (!pin) {
      next.pin = "PIN wajib diisi."
    } else if (!/^\d{6}$/.test(pin)) {
      next.pin = "PIN harus 6 digit angka."
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setStatus(null)

    if (!validate()) return

    setLoading(true)
    setErrors({})

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loginId: userId.trim().toUpperCase(),
          password: pin,
        }),
      })

      const data = (await res.json().catch(() => null)) as
        | { user?: { role?: "guru" | "murid" | "peneliti" }; error?: string }
        | null

      if (!res.ok || !data?.user?.role) {
        const msg = data?.error || "ID pengguna atau PIN tidak sesuai."
        setErrors({ form: msg })
        setPopup({ title: "Gagal Masuk", message: msg, tone: "danger" })
        return
      }

      const destination =
        data.user.role === "guru"
          ? "/guru/dashboard"
          : data.user.role === "murid"
            ? "/murid/lkpd/lkpd-1"
            : "/peneliti/dashboard"

      // Pemicu fullscreen pada gesture submit login murid (best-effort; browser bisa menolak).
      if (data.user.role === "murid" && typeof document !== "undefined" && !document.fullscreenElement) {
        try {
          await document.documentElement.requestFullscreen()
        } catch {
          // Diabaikan: murid bisa aktifkan fullscreen lewat tombol "Yuk Kita Mulai" / banner.
        }
      }

      setStatus("Berhasil masuk. Mengalihkan...")
      setPopup({ title: "Berhasil Masuk", message: "Login berhasil. Kamu akan dialihkan...", tone: "success" })
      router.replace(destination)
      router.refresh()
    } catch {
      const msg = "Tidak dapat terhubung ke server. Coba lagi."
      setErrors({ form: msg })
      setPopup({ title: "Gagal Masuk", message: msg, tone: "danger" })
    } finally {
      setLoading(false)
    }
  }

  const onDemoLogin = async (role: "murid" | "guru") => {
    if (loading) return
    setStatus(null)
    setErrors({})
    setLoading(true)
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      })
      const data = (await res.json().catch(() => null)) as
        | { user?: { role?: "guru" | "murid" } }
        | null

      if (!res.ok || !data?.user?.role) {
        const msg = "Gagal masuk mode uji coba. Coba lagi."
        setErrors({ form: msg })
        setPopup({ title: "Gagal Masuk", message: msg, tone: "danger" })
        return
      }

      const destination = data.user.role === "guru" ? "/guru/dashboard" : "/murid/lkpd/lkpd-1"
      if (data.user.role === "murid" && typeof document !== "undefined" && !document.fullscreenElement) {
        try { await document.documentElement.requestFullscreen() } catch { /* ignored */ }
      }
      const msg = role === "murid" ? "Berhasil masuk sebagai murid uji coba." : "Berhasil masuk sebagai guru contoh."
      setStatus(msg)
      setPopup({ title: "Berhasil Masuk", message: msg, tone: "success" })
      router.replace(destination)
      router.refresh()
    } catch {
      const msg = "Tidak dapat terhubung ke server. Coba lagi."
      setErrors({ form: msg })
      setPopup({ title: "Gagal Masuk", message: msg, tone: "danger" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className={cn(
        "login-scale-in w-full max-w-[420px] rounded-[20px] border border-[#E7E2D9] bg-white p-7 shadow-[0_14px_40px_-20px_rgba(31,41,55,0.10)] sm:p-8",
        className
      )}
    >
      {popup && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true">
              <div className={`w-full max-w-sm rounded-2xl border ${popup.tone === "success" ? "border-emerald-200" : "border-red-200"} bg-white p-5 shadow-2xl`}>
                <p className={`text-base font-semibold ${popup.tone === "success" ? "text-emerald-700" : "text-red-700"}`}>{popup.title}</p>
                <p className="mt-2 text-sm text-[#374151]">{popup.message}</p>
                <div className="mt-4 flex justify-end">
                  <button type="button" onClick={() => setPopup(null)} className="rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59]">OK</button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
      <div className="login-fade-up mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-[#CCFBF1] bg-[#F0FDFA]" style={{ animationDelay: "60ms" }}>
        <Lock className="h-[18px] w-[18px] text-[#0F766E]" aria-hidden="true" />
      </div>

      <div className="login-fade-up" style={{ animationDelay: "100ms" }}>
        <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#6B7280]">
          AKSES RUANG BELAJAR
        </p>
        <h1 className="mt-1.5 text-[26px] font-bold tracking-[-0.02em] leading-tight text-[#1F2937]">
          Selamat datang
        </h1>
        <p className="mt-1.5 mb-5 text-[13.5px] leading-relaxed text-[#6B7280] text-pretty">
          Masukkan ID dan PIN untuk melanjutkan ke ruang belajar.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="login-fade-up space-y-1.5" style={{ animationDelay: "150ms" }}>
          <Label htmlFor="login-id" className="text-xs font-medium text-[#1F2937]">
            ID Pengguna
          </Label>
          <div className="relative">
            <User
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <Input
              id="login-id"
              name="loginId"
              type="text"
              autoComplete="username"
              placeholder="Masukkan ID pengguna"
              value={userId}
              aria-invalid={!!errors.id}
              aria-describedby={errors.id ? "login-id-error" : undefined}
              onChange={(e) => {
                setUserId(e.target.value.toUpperCase())
                if (errors.id || errors.form) {
                  setErrors((prev) => ({ ...prev, id: undefined, form: undefined }))
                }
                if (status) setStatus(null)
              }}
              disabled={loading}
              className="h-10 rounded-lg border-[#E7E2D9] bg-white pl-9 text-[#1F2937] placeholder:text-[#9CA3AF] transition-[border-color,box-shadow] duration-150 hover:border-[#D1C9BC] focus-visible:border-[#0F766E] focus-visible:ring-2 focus-visible:ring-[#0F766E]/15"
            />
          </div>
          {errors.id ? (
            <p id="login-id-error" role="alert" className="login-fade-in text-[11px] leading-relaxed text-[#E11D48]">
              {errors.id}
            </p>
          ) : null}
        </div>

        <div className="login-fade-up space-y-1.5" style={{ animationDelay: "200ms" }}>
          <Label htmlFor="login-pin" className="text-xs font-medium text-[#1F2937]">
            PIN (6 digit)
          </Label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <Input
              id="login-pin"
              name="password"
              type={showPin ? "text" : "password"}
              inputMode="numeric"
              autoComplete="current-password"
              maxLength={6}
              pattern="[0-9]*"
              placeholder="Masukkan 6 digit PIN"
              value={pin}
              aria-invalid={!!errors.pin}
              aria-describedby={errors.pin ? "login-pin-error" : undefined}
              onChange={(e) => {
                const next = e.target.value.replace(/\D/g, "").slice(0, 6)
                setPin(next)
                if (errors.pin || errors.form) {
                  setErrors((prev) => ({ ...prev, pin: undefined, form: undefined }))
                }
                if (status) setStatus(null)
              }}
              disabled={loading}
              className="h-10 rounded-lg border-[#E7E2D9] bg-white pr-10 pl-9 text-[#1F2937] placeholder:text-[#9CA3AF] transition-[border-color,box-shadow] duration-150 hover:border-[#D1C9BC] focus-visible:border-[#0F766E] focus-visible:ring-2 focus-visible:ring-[#0F766E]/15"
            />
            <button
              type="button"
              onClick={() => setShowPin((v) => !v)}
              className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#6B7280] transition-colors hover:bg-[#F0FDFA] hover:text-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/30"
              aria-label={showPin ? "Sembunyikan PIN" : "Tampilkan PIN"}
              aria-pressed={showPin}
              disabled={loading}
            >
              {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.pin ? (
            <p id="login-pin-error" role="alert" className="login-fade-in text-[11px] leading-relaxed text-[#E11D48]">
              {errors.pin}
            </p>
          ) : null}
        </div>

        {errors.form ? (
          <p
            role="alert"
            className="login-fade-in rounded-lg border border-[#FBCFE0] bg-[#FFF1F5] px-3 py-2.5 text-[11px] leading-relaxed text-[#E11D48]"
          >
            {errors.form}
          </p>
        ) : null}

        {status ? (
          <p
            role="status"
            className="login-fade-in rounded-lg border border-[#CCFBF1] bg-[#F0FDFA] px-3 py-2.5 text-[11px] leading-relaxed text-[#0F766E]"
          >
            {status}
          </p>
        ) : null}

        <div className="login-fade-up pt-1" style={{ animationDelay: "260ms" }}>
          <Button
            type="submit"
            className="group h-11 w-full rounded-xl bg-[#0F766E] text-sm font-semibold text-white shadow-[0_2px_8px_-2px_rgba(15,118,110,0.35)] transition-colors hover:bg-[#115E59] active:translate-y-[1px] focus-visible:ring-[#0F766E]/30"
            disabled={loading}
          >
            {loading ? (
              <>
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                Memproses...
              </>
            ) : (
              <>
                <span>Masuk ke Ruang Belajar</span>
                <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
      </form>

      <div className="login-fade-up mt-6 flex items-start gap-2.5 border-t border-[#E7E2D9] pt-5" style={{ animationDelay: "320ms" }}>
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
        <p className="text-[11px] leading-relaxed text-[#6B7280]">
          Mau mencoba dulu? Masuk sebagai{" "}
          <button type="button" onClick={() => void onDemoLogin("murid")} disabled={loading} className="font-bold underline-offset-2 hover:underline disabled:opacity-60">
            murid contoh
          </button>{" "}
          atau{" "}
          <button type="button" onClick={() => void onDemoLogin("guru")} disabled={loading} className="font-bold underline-offset-2 hover:underline disabled:opacity-60">
            guru contoh
          </button>
          . Data contoh tidak dikirim ke Database.
        </p>
      </div>
    </div>
  )
}
