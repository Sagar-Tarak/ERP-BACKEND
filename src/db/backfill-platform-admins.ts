import { env } from "../config/env";
import { prisma } from "./prisma";
import { runInTransaction } from "./after-commit";
// Explicit deployment operation only. Email configuration is never read by runtime guards.
async function main() {
  if (!env.SUPER_ADMIN_EMAILS.size)
    throw new Error(
      "Specify existing administrator emails in SUPER_ADMIN_EMAILS for this one-time backfill",
    );
  await runInTransaction(async (tx) => {
    for (const email of env.SUPER_ADMIN_EMAILS) {
      const user = await tx.users.findUnique({ where: { email } });
      if (!user) throw new Error(`Existing user required: ${email}`);
      await tx.platformAdmins.upsert({
        where: { userId: user.id },
        create: {
          id: crypto.randomUUID(),
          userId: user.id,
          isSuperAdmin: true,
        },
        update: { isSuperAdmin: true },
      });
      await tx.auditLogs.create({
        data: {
          id: crypto.randomUUID(),
          userId: user.id,
          action: "update",
          tableName: "platform_admins",
          recordId: user.id,
          newValues: { isSuperAdmin: true },
          metadata: { source: "explicit migration backfill" },
        },
      });
      console.log(`Backfilled platform authority for ${email}`);
    }
  });
}
main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
