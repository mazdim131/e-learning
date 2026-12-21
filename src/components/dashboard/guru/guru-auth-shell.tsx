"use client";

import * as React from "react";
import { RoleProvider, type AuthUser } from "@/components/auth/role-context";
import { GuruShell } from "@/components/dashboard/guru/guru-shell";

export function GuruAuthShell({
  user,
  children,
}: {
  user: AuthUser;
  children: React.ReactNode;
}) {
  return (
    <RoleProvider initialRole="guru" initialUser={user}>
      <GuruShell>{children}</GuruShell>
    </RoleProvider>
  );
}
