"use client"

import * as React from "react"

import {
  defaultRouteForRole,
  isUserRole,
  type UserRole,
} from "@/lib/rbac"

type RoleContextValue = {
  role: UserRole
  setRole: (role: UserRole) => void
  isReady: boolean
}

const ROLE_STORAGE_KEY = "eduguru-role"

const RoleContext = React.createContext<RoleContextValue | null>(null)

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = React.useState<UserRole>("guru")
  const [isReady, setIsReady] = React.useState(false)

  React.useEffect(() => {
    const stored = window.localStorage.getItem(ROLE_STORAGE_KEY)
    if (isUserRole(stored)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate persisted role after mount
      setRoleState(stored)
    }
    setIsReady(true)
  }, [])

  const setRole = React.useCallback((next: UserRole) => {
    setRoleState(next)
    window.localStorage.setItem(ROLE_STORAGE_KEY, next)
  }, [])

  const value = React.useMemo(() => ({ role, setRole, isReady }), [role, setRole, isReady])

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
