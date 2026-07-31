/**
 * Shifts table schema — mirrors the PersonalShift type.
 * Uses text columns for shiftType, mood, and status for maximum flexibility.
 */

import { pgTable, text, integer, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "./users";

export const shifts = pgTable("shifts", {
  id: uuid("id").defaultRandom().primaryKey(),

  /** Nullable until authentication — will be required once users are added */
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),

  /** ISO date: YYYY-MM-DD */
  date: text("date").notNull(),

  /** Human-readable: "31 July 2026" */
  dateLabel: text("date_label").notNull(),

  hospital: text("hospital").notNull(),
  department: text("department").notNull(),
  shiftType: text("shift_type").notNull(),
  shiftName: text("shift_name"),

  scheduledStart: text("scheduled_start").notNull(),
  scheduledEnd: text("scheduled_end").notNull(),

  actualStart: text("actual_start"),
  actualEnd: text("actual_end"),

  breakMinutes: integer("break_minutes"),
  mood: text("mood"),
  notes: text("notes"),

  status: text("status").notNull().default("upcoming"),

  /** JSON-stringified array of DepartmentSegment */
  segments: text("segments"),
  reminderScheduledTime: text("reminder_scheduled_time"),
  lastReminderAt: text("last_reminder_at"),
  lastReminderResponse: text("last_reminder_response"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Shift = typeof shifts.$inferSelect;
export type NewShift = typeof shifts.$inferInsert;
