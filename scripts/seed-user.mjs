import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { randomBytes, scryptSync } from "node:crypto";

function hashPin(pin) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(pin, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL belum diset.");
  process.exit(1);
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const loginId = process.argv[2] || "guru01";
const fullName = process.argv[3] || "Guru IPA";
const pin = process.argv[4] || "123456";
const role = process.argv[5] || "teacher"; // teacher | student | researcher

const allowedRoles = ["teacher", "student", "researcher"];
if (!allowedRoles.includes(role)) {
  console.error("Role harus salah satu dari:", allowedRoles.join(", "));
  process.exit(1);
}

try {
  const existing = await prisma.user.findUnique({ where: { loginId } });
  if (existing) {
    console.log(`User dengan loginId '${loginId}' sudah ada (id=${existing.id}). Tidak ada perubahan.`);
    process.exit(0);
  }

  const user = await prisma.user.create({
    data: {
      loginId,
      fullName,
      pinHash: hashPin(pin),
      role,
      isActive: true,
    },
    select: { id: true, loginId: true, fullName: true, role: true },
  });

  console.log("User berhasil dibuat:");
  console.log({ ...user, id: user.id.toString(), pin });
  console.log("Simpan PIN ini. PIN tidak disimpan dalam bentuk plain text.");
} finally {
  await prisma.$disconnect();
}
