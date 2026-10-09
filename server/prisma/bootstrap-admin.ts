import { PrismaClient } from "../generated/prisma-v3";
import { hashPassword } from "../lib/password";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const displayName = process.env.BOOTSTRAP_ADMIN_NAME?.trim() ?? "";

  if (!email || !password || password.length < 12) {
    throw new Error("Set BOOTSTRAP_ADMIN_EMAIL and a BOOTSTRAP_ADMIN_PASSWORD of at least 12 characters.");
  }

  const existing = await prisma.admin.findUnique({ where: { email } });
  if (existing) {
    if (displayName && existing.displayName !== displayName) {
      await prisma.admin.update({ where: { id: existing.id }, data: { displayName } });
      console.log("Updated admin display name.");
    } else {
      console.log("Admin already exists.");
    }
    return;
  }

  await prisma.admin.create({
    data: {
      email,
      displayName,
      passwordHash: hashPassword(password),
      role: "ADMIN",
    },
  });
  console.log("Created initial admin.");
}

main()
  .catch((error: unknown) => {
    console.error("Could not bootstrap the initial admin.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
