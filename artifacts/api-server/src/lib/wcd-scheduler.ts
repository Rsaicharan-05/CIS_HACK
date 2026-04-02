import cron from "node-cron";
import { db } from "@workspace/db";
import { wcdSites } from "@workspace/db";
import { eq, and, lte, isNull, or, sql } from "drizzle-orm";
import { checkSite } from "./wcd-checker";
import { logger } from "./logger";

let schedulerStarted = false;

export function startWcdScheduler() {
  if (schedulerStarted) return;
  schedulerStarted = true;

  // Run every minute and decide which sites need checking based on their interval
  cron.schedule("* * * * *", async () => {
    try {
      const now = new Date();
      const sites = await db.select().from(wcdSites).where(eq(wcdSites.isActive, true));

      for (const site of sites) {
        const intervalMs = site.checkIntervalMinutes * 60 * 1000;
        const lastChecked = site.lastCheckedAt;

        const needsCheck =
          !lastChecked || now.getTime() - lastChecked.getTime() >= intervalMs;

        if (needsCheck) {
          logger.info({ siteId: site.id, url: site.url }, "Scheduled check starting");
          checkSite(site.id).then((result) => {
            if (result.error) {
              logger.warn({ siteId: site.id, error: result.error }, "Scheduled check failed");
            } else {
              logger.info({ siteId: site.id, changed: result.changed, changeType: result.changeType }, "Scheduled check complete");
            }
          }).catch((err) => {
            logger.error({ siteId: site.id, err }, "Unexpected scheduler error");
          });
        }
      }
    } catch (err) {
      logger.error({ err }, "WCD scheduler tick failed");
    }
  });

  logger.info("WCD scheduler started — checking every minute");
}
