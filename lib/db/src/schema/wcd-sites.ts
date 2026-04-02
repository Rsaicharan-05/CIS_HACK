import { pgTable, serial, text, integer, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";

export const wcdSiteStatusEnum = pgEnum("wcd_site_status", [
  "unchanged",
  "changed_minor",
  "changed_major",
  "error",
  "pending",
]);

export const wcdChangeTypeEnum = pgEnum("wcd_change_type", ["minor", "major"]);

export const wcdSites = pgTable("wcd_sites", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  name: text("name").notNull(),
  checkIntervalMinutes: integer("check_interval_minutes").notNull().default(5),
  alertEmail: text("alert_email"),
  isActive: boolean("is_active").notNull().default(true),
  lastCheckedAt: timestamp("last_checked_at"),
  lastChangeAt: timestamp("last_change_at"),
  lastChangeType: wcdChangeTypeEnum("last_change_type"),
  status: wcdSiteStatusEnum("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
