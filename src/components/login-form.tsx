"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, LoaderCircle, Sprout } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type FormErrors = {
  username?: string
  password?: string
  form?: string
}

function isValidusername(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M21.805 10.023h-9.79v3.955h5.627c-.243 1.36-.98 2.513-2.083 3.287v2.73h3.37c1.972-1.815 3.111-4.49 3.111-7.668 0-.74-.067-1.452-.235-2.304Z"
      />
      <path
        fill="#34A853"
        d="M12.015 22c2.82 0 5.186-.934 6.914-2.527l-3.37-2.73c-.934.626-2.13.996-3.544.996-2.726 0-5.033-1.841-5.857-4.316H2.676v2.818A9.997 9.997 0 0 0 12.015 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.158 13.423A6.01 6.01 0 0 1 5.845 12c0-.494.085-.973.313-1.423V7.759H2.676A9.997 9.997 0 0 0 1.615 12c0 1.614.386 3.141 1.061 4.241l3.482-2.818Z"
      />
      <path
        fill="#EA4335"
        d="M12.015 5.958c1.534 0 2.91.527 3.994 1.562l2.996-2.996C17.196 2.796 14.83 1.8 12.015 1.8A9.997 9.997 0 0 0 2.676 7.759l3.482 2.818c.824-2.475 3.131-4.619 5.857-4.619Z"
      />
    </svg>
  )
}

export function LoginForm({ className }: { className?: string }) {
<<<<<<< HEAD
  const [username, setusername] = React.useState("")
=======
  const router = useRouter()
  const [email, setEmail] = React.useState("")
>>>>>>> 844c21dda4914160fee3b32bb2ad2bf9c5b13b7c
  const [password, setPassword] = React.useState("")
  const [remember, setRemember] = React.useState(false)
  const [showPassword, setShowPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [status, setStatus] = React.useState<string | null>(null)

  const validate = () => {
    const next: FormErrors = {}
    const trimmedusername = username.trim()

    if (!trimmedusername) {
      next.username = "username wajib diisi."
    } else if (!isValidusername(trimmedusername)) {
      next.username = "Format username belum tepat. Contoh: nama@sekolah.id"
    }

    if (!password) {
      next.password = "Kata sandi wajib diisi."
    } else if (password.length < 6) {
      next.password = "Kata sandi minimal 6 karakter."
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

    // Front-end only: simulasi proses masuk.
    await new Promise((resolve) => setTimeout(resolve, 1200))
    console.log("[login] submit", { username: username.trim(), remember })

    setLoading(false)
    setStatus("Berhasil masuk. Mengalihkan ke dashboard...")
    router.push("/guru/dashboard")
  }

  return (
    <div className={cn("w-full max-w-[440px]", className)}>
      <div className="mb-8">
        <Link href="/" className="inline-flex items-center gap-3 text-foreground">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#1B6463] text-white shadow-sm">
            <Sprout className="size-5" aria-hidden="true" />
          </span>
          <div className="leading-none">
            <p className="text-[15px] font-semibold tracking-tight text-[#202938]">SainsHub</p>
            <p className="mt-1 text-xs text-[#737A80]">E-Learning IPA</p>
          </div>
        </Link>
      </div>

      <div className="mb-8">
        <p className="text-sm font-medium text-[#1B6463]">Selamat datang kembali</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#202938] sm:text-[2rem]">
          Masuk ke Akun
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#737A80]">
          Lanjutkan progres belajar IPA kamu hari ini.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="text" className="text-[#202938]">Username</Label>
          <Input
            id="username"
            name="username"
            type="username"
            // inputMode="username"
            autoComplete="username"
            placeholder="Masukkan username"
            value={username}
            aria-invalid={!!errors.username}
            aria-describedby={errors.username ? "username-error" : undefined}
            onChange={(e) => {
              setusername(e.target.value)
              if (errors.username) setErrors((prev) => ({ ...prev, username: undefined }))
            }}
            disabled={loading}
            className="h-11 border-[#E5DCD3] bg-white text-[#202938] placeholder:text-[#737A80] focus-visible:border-[#1B6463] focus-visible:ring-[#1B6463]/20"
          />
          {errors.username ? (
            <p id="username-error" role="alert" className="text-sm text-[#DC1E4C]">
              {errors.username}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="password" className="text-[#202938]">Kata sandi</Label>
          </div>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              value={password}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : undefined}
              onChange={(e) => {
                setPassword(e.target.value)
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }))
              }}
              disabled={loading}
              className="h-11 border-[#E5DCD3] bg-white pr-11 text-[#202938] placeholder:text-[#737A80] focus-visible:border-[#1B6463] focus-visible:ring-[#1B6463]/20"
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

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex items-center gap-2.5">
            <Checkbox
              id="remember"
              checked={remember}
              onCheckedChange={(v) => setRemember(v === true)}
              disabled={loading}
              className="border-[#E5DCD3] data-[state=checked]:border-[#1B6463] data-[state=checked]:bg-[#1B6463]"
            />
            <Label htmlFor="remember" className="cursor-pointer text-sm font-normal text-[#737A80]">
              Ingat saya
            </Label>
          </div>
          <Link
            href="#"
            className="text-sm font-medium text-[#316DE1] underline-offset-4 hover:underline"
          >
            Lupa kata sandi?
          </Link>
        </div>

        {errors.form ? (
          <p role="alert" className="rounded-md border border-[#DC1E4C]/20 bg-[#DC1E4C]/5 px-3 py-2 text-sm text-[#DC1E4C]">
            {errors.form}
          </p>
        ) : null}
        {status ? (
          <p
            role="status"
            className="rounded-md border border-[#1F994D]/20 bg-[#1F994D]/8 px-3 py-2 text-sm text-[#1F6B3A]"
          >
            {status}
          </p>
        ) : null}

        <Button
          type="submit"
          className="h-11 w-full bg-[#1B6463] text-white hover:bg-[#2C735D] focus-visible:ring-[#1B6463]/30"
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

      <div className="my-6 flex items-center gap-4">
        <div className="h-px flex-1 bg-[#E5DCD3]" />
        <span className="text-xs text-[#737A80]">atau masuk dengan</span>
        <div className="h-px flex-1 bg-[#E5DCD3]" />
      </div>

      <Button
        type="button"
        variant="outline"
        className="h-11 w-full border-[#E5DCD3] bg-white text-[#202938] hover:bg-[#F7F2E9] hover:text-[#202938]"
        onClick={() => setStatus("Login Google belum dihubungkan (demo UI).")}
        disabled={loading}
      >
        <GoogleIcon className="size-4" />
        Lanjutkan dengan Google
      </Button>

      <p className="mt-8 text-center text-sm text-[#737A80]">
        Belum punya akun?{" "}
        <Link href="#" className="font-medium text-[#316DE1] underline-offset-4 hover:underline">
          Daftar sekarang
        </Link>
      </p>
    </div>
  )
}
