import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth/session";

async function doLogout() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}

export async function POST() {
  return doLogout();
}

export async function GET() {
  return doLogout();
}
