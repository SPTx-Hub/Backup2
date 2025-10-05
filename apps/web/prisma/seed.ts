import { PrismaClient, Role, InstStatus } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = "admin@example.com";
  const adminPass = "Admin1234!";
  const hash = await bcrypt.hash(adminPass, 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: Role.ADMIN },
    create: { email: adminEmail, password: hash, role: Role.ADMIN },
  });
  console.log("✔ Admin:", admin.email, "(password:", adminPass, ")");

  const inst = await prisma.institution.create({
    data: {
      name: "Sample Institute",
      status: InstStatus.PENDING,
      ownerId: admin.id,
    },
  });
  console.log("✔ Institution (PENDING):", inst.name);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
