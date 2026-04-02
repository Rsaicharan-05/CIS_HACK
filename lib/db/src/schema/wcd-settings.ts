import { pgTable, serial, text, integer, boolean } from "drizzle-orm/pg-core";

export const wcdSettings = pgTable("wcd_settings", {
  id: serial("id").primaryKey(),
  smtpHost: text("smtp_host").notNull().default("smtp.gmail.com"),
  smtpPort: integer("smtp_port").notNull().default(587),
  smtpUser: text("smtp_user").notNull().default(""),
  smtpPassword: text("smtp_password").notNull().default(""),
  smtpFrom: text("smtp_from").notNull().default(""),
  alertsEnabled: boolean("alerts_enabled").notNull().default(false),
});
