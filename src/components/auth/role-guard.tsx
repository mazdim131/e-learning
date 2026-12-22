"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { ShieldAlert, LoaderCircle } from "lucide-react"

import { useRole } from "@/components/auth/role-context"
import { canAccessPath, defaultRouteForRole, ROLE_LABELS, type UserRole } from "@/lib/rbac"

type RoleGuardProps = {
  allowedRoles: UserRole[]
  children: React.ReactNode
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { role, isReady } = useRole()
  const router = useRouter()
  const pathname = usePathname()

  const isAllowed = allowedRoles.includes(role)
  const pathAllowed = canAccessPath(role, pathname)

  React.useEffect(() => {
    if (!isReady) return
    if (!isAllowed || !pathAllowed) {
      router.replace(defaultRouteForRole(role))
    }
  }, [isReady, isAllowed, pathAllowed, router, role])

  if (!isReady) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F7F2E9] text-[#737A80]">
        <div className="flex items-center gap-3 text-sm">
          <LoaderCircle className="size-5 animate-spin text-[#1B6463]" />
          Memuat akses...
        </div>
      </div>
    )
  }

  if (!isAllowed || !pathAllowed) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F7F2E9] px-4 sm:px-6">
        <div className="max-w-md rounded-2xl border border-[#E5DCD3] bg-white p-6 text-center shadow-sm">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-[#DC1E4C]/8 text-[#DC1E4C]">
            <ShieldAlert className="size-6" />
          </div>
          <h2 className="text-lg font-semibold text-[#202938]">Akses dibatasi</h2>
          <p className="mt-2 text-sm leading-6 text-[#737A80]">
            Halaman ini tidak tersedia untuk peran <span className="font-medium text-[#202938]">{ROLE_LABELS[role]}</span>. Kamu akan diarahkan ke dashboard yang sesuai.
          </p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
