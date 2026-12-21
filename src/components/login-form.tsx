"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, Info, LoaderCircle, LockKeyhole, Sprout, UserRound } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type FormErrors = {
  email?: string
  password?: string
  form?: string
}

export function LoginForm({ className }: { className?: string }) {
  const router = useRouter()
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [remember, setRemember] = React.useState(false)
  const [showPassword, setShowPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [status, setStatus] = React.useState<string | null>(null)

  const validate = () => {
    const next: FormErrors = {}
    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      next.email = "ID login wajib diisi."
    }

    if (!password) {
      next.password = "Kata sandi / PIN wajib diisi."
    } else if (password.length < 4) {
      next.password = "Kata sandi / PIN minimal 4 karakter."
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
          loginId: email.trim(),
          password,
        }),
      })

      const data = (await res.json().catch(() => null)) as
        | { user?: { role?: "guru" | "murid" | "peneliti" }; error?: string }
        | null

      if (!res.ok || !data?.user?.role) {
        setErrors({ form: data?.error || "Gagal masuk. Periksa ID dan kata sandi." })
        return
      }

      const destination =
        data.user.role === "guru"
          ? "/guru/dashboard"
          : data.user.role === "murid"
            ? "/murid/dashboard"
            : "/peneliti/dashboard"

      setStatus("Berhasil masuk. Mengalihkan...")
      router.replace(destination)
      router.refresh()
    } catch {
      setErrors({ form: "Tidak dapat terhubung ke server. Coba lagi." })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={cn("w-full", className)}>
      <div className="mb-6 sm:mb-8">
        <Link href="/" className="inline-flex items-center gap-3 text-foreground">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#1B6463] text-white shadow-sm">
            <Sprout className="size-5" aria-hidden="true" />
          </span>
          <div className="leading-none">
            <p className="text-[15px] font-semibold tracking-tight text-[#202938]">RuangSains</p>
            <p className="mt-1 text-xs text-[#737A80]">E-Modul PBL Distraction-Aware</p>
          </div>
        </Link>
      </div>

      <div className="mb-6 sm:mb-8">
        {/* <p className="inline-flex items-center rounded-full border border-[#D7ECE8] bg-[#F0FAF8] px-3 py-1 text-xs font-medium text-[#1B6463]">
          Akses akun SainsHub
        </p> */}
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#202938] sm:text-[2rem]">
          Masuk ke Akun
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#737A80] sm:mt-3">
          Gunakan ID login dan kata sandi/PIN yang diberikan.
        </p>
      </div>
{/* 
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#E7EFEA] bg-[#F7FAF7] px-3.5 py-3 text-sm text-[#5F6B66]">
        <Info className="mt-0.5 size-4 shrink-0 text-[#1B6463]" aria-hidden="true" />
        <p className="leading-5">
          <span className="font-medium text-[#2F3A37]">Guru</span> masuk dengan akun sekolah. <span className="font-medium text-[#2F3A37]">Murid</span> gunakan ID & PIN dari guru.
        </p>
      </div> */}

      <form onSubmit={onSubmit} className="space-y-4 sm:space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="email" className="text-[#202938]">ID Login</Label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8A9490]" />
            <Input
              id="email"
              name="loginId"
              type="text"
              autoComplete="username"
              placeholder="Contoh: guru01 atau S-901"
              value={email}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : undefined}
              onChange={(e) => {
                setEmail(e.target.value)
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }))
              }}
              disabled={loading}
              className="h-11 border-[#E5DCD3] bg-white pl-10 text-[#202938] placeholder:text-[#8A9490] focus-visible:border-[#1B6463] focus-visible:ring-[#1B6463]/20"
            />
          </div>
          {errors.email ? (
            <p id="email-error" role="alert" className="text-sm text-[#DC1E4C]">
              {errors.email}
            </p>
          ) : (
            <p className="text-xs text-[#7A8480]">Masukkan ID yang terdaftar di sistem.</p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="password" className="text-[#202938]">Kata sandi / PIN</Label>
          </div>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8A9490]" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi atau PIN"
              value={password}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : undefined}
              onChange={(e) => {
                setPassword(e.target.value)
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }))
              }}
              disabled={loading}
              className="h-11 border-[#E5DCD3] bg-white pr-11 pl-10 text-[#202938] placeholder:text-[#8A9490] focus-visible:border-[#1B6463] focus-visible:ring-[#1B6463]/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-[#737A80] transition-colors hover:bg-[#F7F2E9] hover:text-[#202938] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6463]/30"
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              aria-pressed={showPassword}
              disabled={loading}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password ? (
            <p id="password-error" role="alert" className="text-sm text-[#DC1E4C]">
              {errors.password}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-1">
          <div className="flex items-center gap-2.5">
            <Checkbox
              id="remember"
              checked={remember}
              onCheckedChange={(v) => setRemember(v === true)}
              disabled={loading}
              className="border-[#D8D2C9] data-[state=checked]:border-[#1B6463] data-[state=checked]:bg-[#1B6463]"
            />
            <Label htmlFor="remember" className="cursor-pointer text-sm font-normal text-[#737A80]">
              Ingat perangkat ini
            </Label>
          </div>
          <span className="text-xs text-[#8A9490]">Lupa PIN? Hubungi guru/admin.</span>
        </div>

        {errors.form ? (
          <p role="alert" className="rounded-xl border border-[#F2C8D1] bg-[#FFF5F7] px-3 py-2.5 text-sm text-[#C81E4A]">
            {errors.form}
          </p>
        ) : null}
        {status ? (
          <p
            role="status"
            className="rounded-xl border border-[#BFE3CF] bg-[#F2FBF6] px-3 py-2.5 text-sm text-[#1F6B3A]"
          >
            {status}
          </p>
        ) : null}

        <Button
          type="submit"
          className="h-11 w-full bg-[#1B6463] text-white shadow-sm hover:bg-[#185856] focus-visible:ring-[#1B6463]/30"
          disabled={loading}
        >
          {loading ? (
            <>
              <LoaderCircle className="size-4 animate-spin" />
              Memproses...
            </>
          ) : (
            "Masuk"
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs leading-5 text-[#8A9490] sm:mt-8">
        Dengan masuk, kamu menggunakan akun yang terdaftar pada sistem sekolah.
      </p>
    </div>
  )
}
