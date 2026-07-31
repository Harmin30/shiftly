/**
 * Leaves table scaffold — mirrors the existing LeaveEntry type.
 *
 * Maps directly to the types defined in src/lib/store/types.ts.
 * Will store leave applications and status when cloud sync is introduced.
 */

import { pgEnum, pgTable, text, integer, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "./users";

export const leaveTypeEnum = pgEnum("leave_type", [
  "full",
  "half",
  "vacation",
  "sick",
  "conference",
  "training",
  "personal",
]);

export const leaveStatusEnum = pgEnum("leave_status", ["approved", "pending"]);

export const leaves = pgTable("leaves", {
  id: uuid("id").defaultRandom().primaryKey(),

  /** Nullable until authentication is implemented */
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),

  /** ISO date string: YYYY-MM-DD */
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),

  leaveType: leaveTypeEnum("leave_type").notNull(),
  reason: text("reason"),
  notes: text("notes"),

  daysCount: integer("days_count").notNull().default(1),
  status: leaveStatusEnum("status").notNull().default("pending"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Leave = typeof leaves.$inferSelect;
export type NewLeave = typeof leaves.$inferInsert;
