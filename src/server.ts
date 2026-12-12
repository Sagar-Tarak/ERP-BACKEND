import "dotenv/config";
import app from "./app";
import { logger } from "./lib/logger";
import { env } from "./config/env";
import { prisma } from "./db/prisma";

const PORT = env.PORT;

const server = app.listen(PORT, () => {
  logger.info(`Server running at http://localhost:${PORT}`);
});

let shuttingDown = false;
function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  const forcedExit = setTimeout(() => {
    logger.error("Shutdown timed out");
    process.exit(1);
  }, 10_000);
  forcedExit.unref();
  server.close(async (error) => {
    try {
      await prisma.$disconnect();
      clearTimeout(forcedExit);
      process.exitCode = error ? 1 : 0;
    } catch (error) {
      clearTimeout(forcedExit);
      logger.error({ error }, "Database shutdown failed");
      process.exitCode = 1;
    }
  });
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
