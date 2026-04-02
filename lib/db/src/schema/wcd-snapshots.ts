import { pgTable, serial, integer, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { wcdSites } from "./wcd-sites";
import { wcdChangeTypeEnum } from "./wcd-sites";

export const wcdSnapshots = pgTable("wcd_snapshots", {
  id: serial("id").primaryKey(),
  siteId: integer("site_id")
    .notNull()
    .references(() => wcdSites.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  contentHash: text("content_hash").notNull(),
  changeType: wcdChangeTypeEnum("change_type"),
  addedLines: integer("added_lines").notNull().default(0),
  removedLines: integer("removed_lines").notNull().default(0),
  diffJson: text("diff_json"),
  checkedAt: timestamp("checked_at").notNull().defaultNow(),
  hasError: boolean("has_error").notNull().default(false),
  errorMessage: text("error_message"),
});
