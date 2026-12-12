import "dotenv/config";
import { prisma } from "./src/db/prisma";

const allUsers = await prisma.users.findMany();
const allSessions = await prisma.sessions.findMany();

console.log("=== Users ===");
console.log(allUsers);

console.log("\n=== Sessions ===");
console.log(allSessions);

process.exit(0);
