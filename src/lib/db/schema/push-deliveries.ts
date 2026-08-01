import { pgTable, text, integer, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "./users";

/**
 * Tracks individual notification delivery attempts per device endpoint.
 * Acts as the source of truth for idempotency and per-device retries.
 */
export const pushDeliveryLogs = pgTable("push_delivery_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  notificationId: text("notification_id").notNull(),
  shiftId: text("shift_id"),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull(),
  type: text("type").notNull(),
  status: text("status").notNull(), // 'delivered' | 'failed' | 'skipped' | 'expired'
  retryCount: integer("retry_count").default(0).notNull(),
  nextRetryAt: timestamp("next_retry_at", { withTimezone: true }),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Stores run-level execution metrics for background cron dispatchers.
 */
export const pushExecutionRuns = pgTable("push_execution_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  dueCount: integer("due_count").default(0).notNull(),
  deliveredCount: integer("delivered_count").default(0).notNull(),
  skippedCount: integer("skipped_count").default(0).notNull(),
  expiredCount: integer("expired_count").default(0).notNull(),
  failedCount: integer("failed_count").default(0).notNull(),
  durationMs: integer("duration_ms"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Distributed execution lock to prevent overlapping cron runs.
 */
export const pushExecutionLocks = pgTable("push_execution_locks", {
  lockKey: text("lock_key").primaryKey(),
  lockedAt: timestamp("locked_at", { withTimezone: true }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export type PushDeliveryLog = typeof pushDeliveryLogs.$inferSelect;
export type NewPushDeliveryLog = typeof pushDeliveryLogs.$inferInsert;
export type PushExecutionRun = typeof pushExecutionRuns.$inferSelect;
export type PushExecutionLock = typeof pushExecutionLocks.$inferSelect;
