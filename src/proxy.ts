import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "eduguru_session";

const ROLE_HOME: Record<string, string> = {
  guru: "/guru/dashboard",
  murid: "/murid/dashboard",
  // peneliti: "/peneliti/dashboard", nanti di pikirkan lagi
};

function base64urlToBytes(input: string): Uint8Array {
  const pad = "=".repeat((4 - (input.length % 4)) % 4);
  const b64 = (input + pad).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function base64urlDecode(input: string): string {
  return new TextDecoder().decode(base64urlToBytes(input));
}

function bytesToBase64url(bytes: ArrayBuffer): string {
  const arr = new Uint8Array(bytes);
  let bin = "";
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function verifySignature(body: string, sig: string): Promise<boolean> {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) return false;
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const signed = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
    const expected = bytesToBase64url(signed);
    if (expected.length !== sig.length) return false;
    // constant-time compare
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
    return diff === 0;
  } catch {
    return false;
  }
}

async function readRoleFromToken(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const ok = await verifySignature(body, sig);
  if (!ok) return null;
  try {
    const parsed = JSON.parse(base64urlDecode(body)) as { role?: string; exp?: number };
    if (!parsed?.role || !parsed?.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (!["guru", "murid"].includes(parsed.role)) return null;
    return parsed.role;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const role = await readRoleFromToken(token);

  if (pathname === "/") {
    if (role) return NextResponse.redirect(new URL(ROLE_HOME[role] ?? "/login", request.url));
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const isProtected =
    pathname === "/guru" ||
    pathname.startsWith("/guru/") ||
    pathname === "/murid" ||
    pathname.startsWith("/murid/");
    // pathname === "/peneliti" ||
    // pathname.startsWith("/peneliti/");

  const isLogin = pathname === "/login" || pathname.startsWith("/login/");

  if (isProtected && !role) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    const res = NextResponse.redirect(url);
    if (token) res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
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

  if (isLogin && !role && token) {
    // stale/invalid cookie (e.g. SESSION_SECRET changed) -> clear it
    const res = NextResponse.next();
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/guru/:path*", "/murid/:path*", "/peneliti/:path*", "/login"],
};
