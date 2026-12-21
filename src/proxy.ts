import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "eduguru_session";

const ROLE_HOME: Record<string, string> = {
  guru: "/guru/dashboard",
  murid: "/murid/dashboard",
  peneliti: "/peneliti/dashboard",
};

function base64urlDecode(input: string): string {
  // Edge-safe base64url decode
  const pad = "=".repeat((4 - (input.length % 4)) % 4);
  const b64 = (input + pad).replace(/-/g, "+").replace(/_/g, "/");
  return atob(b64);
}

function readRoleFromToken(token: string | undefined): string | null {
  if (!token) return null;
  const [body] = token.split(".");
  if (!body) return null;
  try {
    const parsed = JSON.parse(base64urlDecode(body)) as { role?: string; exp?: number };
    if (!parsed?.role || !parsed?.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (!["guru", "murid", "peneliti"].includes(parsed.role)) return null;
    return parsed.role;
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const role = readRoleFromToken(token);

  const isProtected =
    pathname === "/guru" ||
    pathname.startsWith("/guru/") ||
    pathname === "/murid" ||
    pathname.startsWith("/murid/") ||
    pathname === "/peneliti" ||
    pathname.startsWith("/peneliti/");

  const isLogin = pathname === "/login" || pathname.startsWith("/login/");

  if (isProtected && !role) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (isProtected && role) {
    const allowedPrefix =
      role === "guru" ? "/guru" : role === "murid" ? "/murid" : "/peneliti";
    if (!(pathname === allowedPrefix || pathname.startsWith(allowedPrefix + "/"))) {
      return NextResponse.redirect(new URL(ROLE_HOME[role] ?? "/login", request.url));
    }
  }

  if (isLogin && role) {
    return NextResponse.redirect(new URL(ROLE_HOME[role] ?? "/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/guru/:path*", "/murid/:path*", "/peneliti/:path*", "/login"],
};
