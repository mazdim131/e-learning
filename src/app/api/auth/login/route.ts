import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPin } from "@/lib/auth/password";
import { setSessionCookie } from "@/lib/auth/session";
import { dbRoleToAppRole } from "@/lib/auth/server";

type LoginBody = {
  loginId?: unknown;
  password?: unknown;
};

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function POST(request: Request) {
  let body: LoginBody;
  try {
    body = (await request.json()) as LoginBody;
  } catch {
    return badRequest("Body request tidak valid.");
  }

  const loginIdRaw = typeof body.loginId === "string" ? body.loginId.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!loginIdRaw || !password) {
    return badRequest("ID login dan kata sandi wajib diisi.");
  }
  if (loginIdRaw.length > 100 || password.length > 200) {
    return badRequest("Input tidak valid.");
  }

  // Case-insensitive lookup: accept "guru01" / "GURU01" / "Guru01"
  const user = await prisma.user.findFirst({
    where: { loginId: { equals: loginIdRaw, mode: "insensitive" } },
    select: {
      id: true,
      fullName: true,
      loginId: true,
      pinHash: true,
      role: true,
      isActive: true,
    },
  });

  // Generic message to avoid account enumeration.
  const invalid = () =>
    NextResponse.json({ error: "ID login atau kata sandi salah." }, { status: 401 });

  if (!user || !user.isActive) return invalid();

  const ok = verifyPin(password, user.pinHash);
  if (!ok) return invalid();

  await setSessionCookie({
    sub: user.id.toString(),
    role: dbRoleToAppRole(user.role),
    name: user.fullName,
    loginId: user.loginId,
  });

  return NextResponse.json({
    user: {
      id: user.id.toString(),
      fullName: user.fullName,
      loginId: user.loginId,
      role: dbRoleToAppRole(user.role),
    },
  });
}
