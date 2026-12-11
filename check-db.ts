import "dotenv/config";
import { db } from "./src/db";
import { users, sessions } from "./src/db/schema/auth";

const allUsers = await db.select().from(users);
const allSessions = await db.select().from(sessions);

console.log("=== Users ===");
console.log(allUsers);

console.log("\n=== Sessions ===");
console.log(allSessions);

process.exit(0);
