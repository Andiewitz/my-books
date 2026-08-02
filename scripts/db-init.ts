import { ensureSchema } from "../lib/db";

async function main() {
  console.log("Initializing database schema and seed data...");
  await ensureSchema();
  console.log("Database ready.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to initialize database:", err);
  process.exit(1);
});
