"use client"

import * as React from "react"

import {
  defaultRouteForRole,
  isUserRole,
  type UserRole,
} from "@/lib/rbac"

export type AuthUser = {
  id: string
  fullName: string
  loginId: string
  role: UserRole
}

type RoleContextValue = {
  role: UserRole
  setRole: (role: UserRole) => void
  isReady: boolean
  user: AuthUser | null
  setUser: (user: AuthUser | null) => void
}

const ROLE_STORAGE_KEY = "eduguru-role"

const RoleContext = React.createContext<RoleContextValue | null>(null)

export function RoleProvider({
  children,
  initialRole,
  initialUser = null,
}: {
  children: React.ReactNode
  initialRole?: UserRole
  initialUser?: AuthUser | null
}) {
  const [role, setRoleState] = React.useState<UserRole>(initialRole ?? "guru")
  const [user, setUser] = React.useState<AuthUser | null>(initialUser)
  const [isReady, setIsReady] = React.useState(Boolean(initialRole))

  React.useEffect(() => {
    // When server provides the role (authenticated layouts), trust it.
    if (initialRole) {
      setRoleState(initialRole)
      setUser(initialUser ?? null)
      setIsReady(true)
      return
    }
    const stored = window.localStorage.getItem(ROLE_STORAGE_KEY)
    if (isUserRole(stored)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate persisted role after mount
      setRoleState(stored)
    }
    setIsReady(true)
  }, [initialRole, initialUser])

  const setRole = React.useCallback((next: UserRole) => {
    setRoleState(next)
    window.localStorage.setItem(ROLE_STORAGE_KEY, next)
  }, [])

  const value = React.useMemo(
    () => ({ role, setRole, isReady, user, setUser }),
    [role, setRole, isReady, user]
  )

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>
}

export function useRole() {
  const ctx = React.useContext(RoleContext)
  if (!ctx) {
    throw new Error("useRole must be used within RoleProvider")
  }
  return ctx
}

export function useRoleDefaultRoute() {
  const { role } = useRole()
  return defaultRouteForRole(role)
}
