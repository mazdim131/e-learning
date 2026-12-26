import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth/session";

type DemoBody = {
  role?: unknown;
};

export async function POST(request: Request) {
  let body: DemoBody = {};
  try {
    body = (await request.json()) as DemoBody;
  } catch {
    // allow empty body
  }

  const role = body.role === "guru" ? "guru" : "murid";

  if (role === "murid") {
    await setSessionCookie({
      sub: "demo-murid",
      role: "murid",
      name: "uji coba",
      loginId: "DEMO-MURID",
    });

    return NextResponse.json({
      user: {
        id: "demo-murid",
        fullName: "uji coba",
        loginId: "DEMO-MURID",
        role: "murid",
      },
    });
  }

  await setSessionCookie({
    sub: "demo-guru",
    role: "guru",
    name: "Guru Contoh",
    loginId: "DEMO-GURU",
  });

  return NextResponse.json({
    user: {
      id: "demo-guru",
      fullName: "Guru Contoh",
      loginId: "DEMO-GURU",
      role: "guru",
    },
  });
}
