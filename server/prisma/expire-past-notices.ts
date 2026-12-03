import { PrismaClient } from "../generated/prisma-v3";

const prisma = new PrismaClient();

async function expireNotice(
  label: string,
  title: string,
  publishedDate: string,
  expiresAt: Date,
) {
  const publishedAt = new Date(`${publishedDate}T00:00:00.000Z`);
  const matches = await prisma.announcement.findMany({
    where: {
      title: { contains: title },
      publishedAt: {
        gte: publishedAt,
        lt: new Date(publishedAt.getTime() + 24 * 60 * 60 * 1000),
      },
    },
    select: { id: true, title: true, expiresAt: true },
  });

  if (matches.length > 1) {
    throw new Error(`More than one ${label} notice matched; refusing to update ambiguous records.`);
  }
  const match = matches[0];
  if (!match) {
    console.warn(`No ${label} notice matched for expiry update.`);
    return;
  }
  if (match.expiresAt) {
    console.log(`${match.title} already has an expiry date.`);
    return;
  }

  await prisma.announcement.update({
    where: { id: match.id },
    data: { expiresAt },
  });
  console.log(`${match.title} expires ${expiresAt.toISOString()}.`);
}

async function main() {
  await expireNotice(
    "wedding",
    "Wedding",
    "2026-10-11",
    new Date("2026-10-12T00:00:00+02:00"),
  );
  await expireNotice(
    "Synod Historical Tour",
    "Synod Historical Tour",
    "2026-10-05",
    new Date("2026-10-24T00:00:00+02:00"),
  );
}

main()
  .catch((error: unknown) => {
    console.error("Could not expire past notices.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
