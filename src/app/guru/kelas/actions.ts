"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";
import { generatePin, hashPin } from "@/lib/auth/password";

export type StudentRow = {
  id: string; // db id
  loginId: string;
  fullName: string;
  anonCode: string;
  isActive: boolean;
  classId: string;
  className: string;
  groupName: string;
};

type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function clean(value: unknown, max = 120) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function listStudentsAction(): Promise<ActionResult<StudentRow[]>> {
  const teacher = await requireRole(["guru"]);

  const students = await prisma.user.findMany({
    where: {
      role: "student",
      ...(teacher.schoolId ? { OR: [{ schoolId: teacher.schoolId }, { schoolId: null }] } : {}),
    },
    select: {
      id: true, loginId: true, fullName: true, anonCode: true, isActive: true,
      classMemberships: { select: { classId: true, groupName: true, class: { select: { name: true } } }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  return {
    ok: true,
    data: students.map((s) => ({
      id: s.id.toString(),
      loginId: s.loginId,
      fullName: s.fullName,
      anonCode: s.anonCode ?? "",
      isActive: s.isActive,
      classId: s.classMemberships[0]?.classId.toString() ?? "",
      className: s.classMemberships[0]?.class.name ?? "",
      groupName: s.classMemberships[0]?.groupName ?? "",
    })),
  };
}

async function resolveTeacherClass(classIdRaw: unknown, teacherId: bigint) {
  const classId = clean(classIdRaw, 30);
  if (!classId) return { ok: true as const, data: null };
  let id: bigint;
  try { id = BigInt(classId); } catch { return { ok: false as const, error: "Kelas tidak valid." }; }
  const cls = await prisma.class.findUnique({ where: { id }, select: { id: true, teacherId: true, name: true } });
  if (!cls || cls.teacherId !== teacherId) return { ok: false as const, error: "Kelas tidak ditemukan." };
  return { ok: true as const, data: cls };
}

async function setStudentClass(studentId: bigint, classId: bigint | null, groupName?: string | null) {
  // simple single-class membership for MVP
  await prisma.classMember.deleteMany({ where: { studentId } });
  if (classId) {
    await prisma.classMember.create({ data: { studentId, classId, groupName: groupName || null } });
  }
}

export async function createStudentAction(input: {
  loginId: string;
  fullName: string;
  anonCode?: string;
  classId?: string;
  groupName?: string;
}): Promise<ActionResult<{ student: StudentRow; pin: string }>> {
  const teacher = await requireRole(["guru"]);

  const loginId = clean(input.loginId, 100);
  const fullName = clean(input.fullName, 150);
  const anonCode = clean(input.anonCode ?? "", 50);
  const groupName = clean(input.groupName ?? "", 100);

  if (!loginId || !fullName) {
    return { ok: false, error: "ID login dan nama murid wajib diisi." };
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(loginId)) {
    return { ok: false, error: "ID login hanya boleh huruf, angka, titik, underscore, atau strip." };
  }

  const classRes = await resolveTeacherClass(input.classId, teacher.id);
  if (!classRes.ok) return classRes;

  const existing = await prisma.user.findUnique({ where: { loginId }, select: { id: true } });
  if (existing) {
    return { ok: false, error: "ID login sudah digunakan. Gunakan ID lain." };
  }
  if (anonCode) {
    const existingAnon = await prisma.user.findUnique({ where: { anonCode }, select: { id: true } });
    if (existingAnon) {
      return { ok: false, error: "Kode anonim sudah digunakan. Gunakan kode lain." };
    }
  }

  const pin = generatePin(6);
  const pinHash = hashPin(pin);

  const student = await prisma.user.create({
    data: {
      loginId,
      fullName,
      anonCode: anonCode || null,
      pinHash,
      role: "student",
      schoolId: teacher.schoolId,
      isActive: true,
    },
    select: { id: true, loginId: true, fullName: true, anonCode: true, isActive: true },
  });

  if (classRes.data) {
    await setStudentClass(student.id, classRes.data.id, groupName);
  }

  revalidatePath("/guru/kelas");
  revalidatePath("/guru/dashboard");

  return {
    ok: true,
    data: {
      student: {
        id: student.id.toString(),
        loginId: student.loginId,
        fullName: student.fullName,
        anonCode: student.anonCode ?? "",
        isActive: student.isActive,
        classId: classRes.data?.id.toString() ?? "",
        className: classRes.data?.name ?? "",
        groupName: classRes.data ? groupName : "",
      },
      pin,
    },
  };
}

export async function updateStudentAction(input: {
  id: string;
  loginId: string;
  fullName: string;
  anonCode?: string;
  classId?: string;
  groupName?: string;
}): Promise<ActionResult<StudentRow>> {
  const teacher = await requireRole(["guru"]);

  const id = clean(input.id, 30);
  const loginId = clean(input.loginId, 100);
  const fullName = clean(input.fullName, 150);
  const anonCode = clean(input.anonCode ?? "", 50);
  const groupName = clean(input.groupName ?? "", 100);

  if (!id || !loginId || !fullName) {
    return { ok: false, error: "Data murid tidak lengkap." };
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(loginId)) {
    return { ok: false, error: "ID login hanya boleh huruf, angka, titik, underscore, atau strip." };
  }

  let studentId: bigint;
  try {
    studentId = BigInt(id);
  } catch {
    return { ok: false, error: "ID murid tidak valid." };
  }

  const target = await prisma.user.findUnique({
    where: { id: studentId },
    select: { id: true, role: true, schoolId: true },
  });
  if (!target || target.role !== "student") {
    return { ok: false, error: "Murid tidak ditemukan." };
  }
  if (teacher.schoolId && target.schoolId && target.schoolId !== teacher.schoolId) {
    return { ok: false, error: "Tidak punya akses ke murid ini." };
  }

  const classRes = await resolveTeacherClass(input.classId, teacher.id);
  if (!classRes.ok) return classRes;

  const duplicate = await prisma.user.findUnique({ where: { loginId }, select: { id: true } });
  if (duplicate && duplicate.id !== studentId) {
    return { ok: false, error: "ID login sudah digunakan." };
  }
  if (anonCode) {
    const dupAnon = await prisma.user.findUnique({ where: { anonCode }, select: { id: true } });
    if (dupAnon && dupAnon.id !== studentId) {
      return { ok: false, error: "Kode anonim sudah digunakan." };
    }
  }

  const updated = await prisma.user.update({
    where: { id: studentId },
    data: { loginId, fullName, anonCode: anonCode || null },
    select: { id: true, loginId: true, fullName: true, anonCode: true, isActive: true },
  });

  await setStudentClass(studentId, classRes.data?.id ?? null, groupName);

  revalidatePath("/guru/kelas");
  revalidatePath("/guru/dashboard");

  return {
    ok: true,
    data: {
      id: updated.id.toString(),
      loginId: updated.loginId,
      fullName: updated.fullName,
      anonCode: updated.anonCode ?? "",
      isActive: updated.isActive,
      classId: classRes.data?.id.toString() ?? "",
      className: classRes.data?.name ?? "",
      groupName: classRes.data ? groupName : "",
    },
  };
}

export async function resetStudentPinAction(input: {
  id: string;
}): Promise<ActionResult<{ pin: string; loginId: string; fullName: string }>> {
  const teacher = await requireRole(["guru"]);
  const id = clean(input.id, 30);
  if (!id) return { ok: false, error: "ID murid tidak valid." };

  let studentId: bigint;
  try {
    studentId = BigInt(id);
  } catch {
    return { ok: false, error: "ID murid tidak valid." };
  }

  const target = await prisma.user.findUnique({
    where: { id: studentId },
    select: { id: true, role: true, schoolId: true, loginId: true, fullName: true },
  });
  if (!target || target.role !== "student") {
    return { ok: false, error: "Murid tidak ditemukan." };
  }
  if (teacher.schoolId && target.schoolId && target.schoolId !== teacher.schoolId) {
    return { ok: false, error: "Tidak punya akses ke murid ini." };
  }

  const pin = generatePin(6);
  await prisma.user.update({
    where: { id: studentId },
    data: { pinHash: hashPin(pin) },
  });

  return {
    ok: true,
    data: { pin, loginId: target.loginId, fullName: target.fullName },
  };
}

export async function deleteStudentAction(input: { id: string }): Promise<ActionResult<{ id: string }>> {
  const teacher = await requireRole(["guru"]);
  const id = clean(input.id, 30);
  if (!id) return { ok: false, error: "ID murid tidak valid." };

  let studentId: bigint;
  try {
    studentId = BigInt(id);
  } catch {
    return { ok: false, error: "ID murid tidak valid." };
  }

  const target = await prisma.user.findUnique({
    where: { id: studentId },
    select: { id: true, role: true, schoolId: true },
  });
  if (!target || target.role !== "student") {
    return { ok: false, error: "Murid tidak ditemukan." };
  }
  if (teacher.schoolId && target.schoolId && target.schoolId !== teacher.schoolId) {
    return { ok: false, error: "Tidak punya akses ke murid ini." };
  }

  await prisma.user.delete({ where: { id: studentId } });
  revalidatePath("/guru/kelas");

  return { ok: true, data: { id } };
}
export type ClassRow = {
  id: string;
  name: string;
  academicYear: string | null;
  studentCount: number;
};

export async function listClassesAction(): Promise<ActionResult<ClassRow[]>> {
  const teacher = await requireRole(["guru"]);
  const classes = await prisma.class.findMany({
    where: { teacherId: teacher.id },
    include: { _count: { select: { members: true } } },
    orderBy: { createdAt: "desc" },
  });
  return {
    ok: true,
    data: classes.map((c) => ({
      id: c.id.toString(),
      name: c.name,
      academicYear: c.academicYear,
      studentCount: c._count.members,
    })),
  };
}

export async function createClassAction(input: {
  name: string;
  academicYear?: string;
}): Promise<ActionResult<ClassRow>> {
  const teacher = await requireRole(["guru"]);
  const name = clean(input.name, 100);
  const academicYear = clean(input.academicYear ?? "", 20);

  if (!name) return { ok: false, error: "Nama kelas wajib diisi." };
  if (!teacher.schoolId) return { ok: false, error: "Akun guru belum terhubung ke sekolah." };

  // Ensure school has at least one education level + grade level (required by schema)
  let schoolEdu = await prisma.schoolEducationLevel.findFirst({
    where: { schoolId: teacher.schoolId },
    select: { id: true, educationLevelId: true },
  });

  if (!schoolEdu) {
    const edu = await prisma.educationLevel.upsert({
      where: { code: "" },
      update: {},
      create: { code: "", name: "" },
      select: { id: true },
    });
    schoolEdu = await prisma.schoolEducationLevel.create({
      data: { schoolId: teacher.schoolId, educationLevelId: edu.id },
      select: { id: true, educationLevelId: true },
    });
  }

  let grade = await prisma.gradeLevel.findFirst({
    where: { educationLevelId: schoolEdu.educationLevelId },
    select: { id: true },
    orderBy: { id: "asc" },
  });
  if (!grade) {
    grade = await prisma.gradeLevel.upsert({
      where: {
        educationLevelId_gradeNumber: {
          educationLevelId: schoolEdu.educationLevelId,
          gradeNumber: 0,
        },
      },
      update: {},
      create: { educationLevelId: schoolEdu.educationLevelId, gradeNumber: 0, name: "Umum" },
      select: { id: true },
    });
  }

  const created = await prisma.class.create({
    data: {
      name,
      academicYear: academicYear || null,
      teacherId: teacher.id,
      schoolEducationLevelId: schoolEdu.id,
      gradeLevelId: grade.id,
    },
    select: { id: true, name: true, academicYear: true },
  });

  revalidatePath("/guru/kelas");
  revalidatePath("/guru/dashboard");

  return {
    ok: true,
    data: {
      id: created.id.toString(),
      name: created.name,
      academicYear: created.academicYear,
      studentCount: 0,
    },
  };
}
