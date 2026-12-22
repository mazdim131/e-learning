import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  // Return only minimal, non-sensitive session info.
  return NextResponse.json({
    user: {
      id: session.sub,
      fullName: session.name,
      loginId: session.loginId,
      role: session.role,
    },
  });
}
