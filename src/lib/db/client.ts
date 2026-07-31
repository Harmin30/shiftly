/**
 * Drizzle ORM database client for Neon PostgreSQL.
 *
 * Uses @neondatabase/serverless HTTP driver — no persistent TCP/WebSocket
 * connections, optimised for Next.js serverless and edge environments.
 *
 * Connection is validated at import time so configuration errors surface
 * immediately during startup rather than silently at query time.
 */

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    [
      "DATABASE_URL environment variable is not set.",
      "",
      "To fix this:",
      "  1. Copy .env.example to .env.local",
      "  2. Set DATABASE_URL to your Neon connection string",
      "  3. Find it at: https://console.neon.tech → your project → Connection Details",
      "",
      "Example: DATABASE_URL=postgresql://user:pass@ep-xxx.region.aws.neon.tech/dbname?sslmode=require",
    ].join("\n")
  );
}

// Create Neon HTTP SQL executor
const sql = neon(databaseUrl);

/**
 * Drizzle database instance.
 *
 * Import this in Server Components, Route Handlers, and Server Actions.
 * Never import in Client Components — this file runs on the server only.
 *
 * @example
 * import { db } from "@/lib/db";
 * import { users } from "@/lib/db/schema";
 *
 * const result = await db.select().from(users);
 */
export const db = drizzle(sql, { schema, logger: process.env.NODE_ENV === "development" });

export { sql };
