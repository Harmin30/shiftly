/**
 * Users table scaffold — ready for future authentication.
 *
 * Not yet used. Defined here so the database layer can be migrated
 * without major schema restructuring when auth is introduced.
 */

import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),

  /** Display name shown in the app */
  name: text("name").notNull(),

  /** Unique login email — used for future auth */
  email: text("email").notNull().unique(),

  /** Professional role, e.g. "Attending Physician" */
  role: text("role"),

  /** Preferred hospital for new shifts */
  preferredHospital: text("preferred_hospital"),

  /** Primary department/unit */
  department: text("department"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
