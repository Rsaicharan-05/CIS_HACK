import { Router } from "express";
import { db } from "@workspace/db";
import { wcdSites, wcdSnapshots, wcdSettings } from "@workspace/db";
import { eq, desc, sql, and, gte } from "drizzle-orm";
import {
  CreateWcdSiteBody,
  UpdateWcdSiteBody,
  UpdateWcdSettingsBody,
  GetWcdSiteParams,
  UpdateWcdSiteParams,
  DeleteWcdSiteParams,
  CheckWcdSiteNowParams,
  GetWcdSnapshotsParams,
  GetWcdSnapshotDiffParams,
} from "@workspace/api-zod";
import { checkSite } from "../lib/wcd-checker";

const router = Router();

// GET /wcd/dashboard
router.get("/dashboard", async (_req, res) => {
  const sites = await db.select().from(wcdSites);
  const totalSites = sites.length;
  const activeSites = sites.filter((s) => s.isActive).length;
  const sitesWithChanges = sites.filter((s) => s.status === "changed_minor" || s.status === "changed_major").length;
  const sitesWithErrors = sites.filter((s) => s.status === "error").length;

  const [{ count: snapshotCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(wcdSnapshots);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const [{ count: majorChangesToday }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(wcdSnapshots)
    .where(and(eq(wcdSnapshots.changeType, "major"), gte(wcdSnapshots.checkedAt, todayStart)));

  const recentSnapshots = await db
    .select({
      snapshotId: wcdSnapshots.id,
      siteId: wcdSnapshots.siteId,
      changeType: wcdSnapshots.changeType,
      checkedAt: wcdSnapshots.checkedAt,
      addedLines: wcdSnapshots.addedLines,
      removedLines: wcdSnapshots.removedLines,
      siteName: wcdSites.name,
      siteUrl: wcdSites.url,
    })
    .from(wcdSnapshots)
    .innerJoin(wcdSites, eq(wcdSnapshots.siteId, wcdSites.id))
    .orderBy(desc(wcdSnapshots.checkedAt))
    .limit(10);

  res.json({
    totalSites,
    activeSites,
    sitesWithChanges,
    sitesWithErrors,
    totalSnapshots: snapshotCount,
    majorChangesToday,
    recentActivity: recentSnapshots.map((s) => ({
      siteId: s.siteId,
      siteName: s.siteName,
      siteUrl: s.siteUrl,
      snapshotId: s.snapshotId,
      changeType: s.changeType,
      checkedAt: s.checkedAt?.toISOString(),
      addedLines: s.addedLines,
      removedLines: s.removedLines,
    })),
  });
});

// GET /wcd/sites
router.get("/sites", async (_req, res) => {
  const sites = await db.select().from(wcdSites).orderBy(desc(wcdSites.createdAt));
  const result = await Promise.all(
    sites.map(async (site) => {
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(wcdSnapshots)
        .where(eq(wcdSnapshots.siteId, site.id));
      return {
        ...site,
        snapshotCount: count,
        createdAt: site.createdAt.toISOString(),
        lastCheckedAt: site.lastCheckedAt?.toISOString() ?? null,
        lastChangeAt: site.lastChangeAt?.toISOString() ?? null,
      };
    }),
  );
  res.json(result);
});

// POST /wcd/sites
router.post("/sites", async (req, res) => {
  const parsed = CreateWcdSiteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { url, name, checkIntervalMinutes = 5, alertEmail = null } = parsed.data;

  try {
    new URL(url);
  } catch {
    res.status(400).json({ error: "Invalid URL format" });
    return;
  }

  const [site] = await db.insert(wcdSites).values({
    url,
    name,
    checkIntervalMinutes,
    alertEmail,
    isActive: true,
    status: "pending",
  }).returning();

  res.status(201).json({
    ...site,
    snapshotCount: 0,
    createdAt: site.createdAt.toISOString(),
    lastCheckedAt: null,
    lastChangeAt: null,
  });
});

// GET /wcd/sites/:id
router.get("/sites/:id", async (req, res) => {
  const parsed = GetWcdSiteParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }

  const [site] = await db.select().from(wcdSites).where(eq(wcdSites.id, parsed.data.id));
  if (!site) { res.status(404).json({ error: "Site not found" }); return; }

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(wcdSnapshots)
    .where(eq(wcdSnapshots.siteId, site.id));

  res.json({
    ...site,
    snapshotCount: count,
    createdAt: site.createdAt.toISOString(),
    lastCheckedAt: site.lastCheckedAt?.toISOString() ?? null,
    lastChangeAt: site.lastChangeAt?.toISOString() ?? null,
  });
});

// PUT /wcd/sites/:id
router.put("/sites/:id", async (req, res) => {
  const paramsParsed = UpdateWcdSiteParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) { res.status(400).json({ error: "Invalid id" }); return; }

  const bodyParsed = UpdateWcdSiteBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: bodyParsed.error.message }); return; }

  const [updated] = await db
    .update(wcdSites)
    .set(bodyParsed.data)
    .where(eq(wcdSites.id, paramsParsed.data.id))
    .returning();

  if (!updated) { res.status(404).json({ error: "Site not found" }); return; }

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(wcdSnapshots)
    .where(eq(wcdSnapshots.siteId, updated.id));

  res.json({
    ...updated,
    snapshotCount: count,
    createdAt: updated.createdAt.toISOString(),
    lastCheckedAt: updated.lastCheckedAt?.toISOString() ?? null,
    lastChangeAt: updated.lastChangeAt?.toISOString() ?? null,
  });
});

// DELETE /wcd/sites/:id
router.delete("/sites/:id", async (req, res) => {
  const parsed = DeleteWcdSiteParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }

  const [deleted] = await db.delete(wcdSites).where(eq(wcdSites.id, parsed.data.id)).returning();
  if (!deleted) { res.status(404).json({ error: "Site not found" }); return; }
  res.json({ message: "Site deleted" });
});

// POST /wcd/sites/:id/check
router.post("/sites/:id/check", async (req, res) => {
  const parsed = CheckWcdSiteNowParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }

  const [site] = await db.select().from(wcdSites).where(eq(wcdSites.id, parsed.data.id));
  if (!site) { res.status(404).json({ error: "Site not found" }); return; }

  const result = await checkSite(parsed.data.id);
  res.json(result);
});

// GET /wcd/sites/:id/snapshots
router.get("/sites/:id/snapshots", async (req, res) => {
  const parsed = GetWcdSnapshotsParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }

  const snapshots = await db
    .select({
      id: wcdSnapshots.id,
      siteId: wcdSnapshots.siteId,
      contentHash: wcdSnapshots.contentHash,
      changeType: wcdSnapshots.changeType,
      addedLines: wcdSnapshots.addedLines,
      removedLines: wcdSnapshots.removedLines,
      checkedAt: wcdSnapshots.checkedAt,
      hasError: wcdSnapshots.hasError,
      errorMessage: wcdSnapshots.errorMessage,
    })
    .from(wcdSnapshots)
    .where(eq(wcdSnapshots.siteId, parsed.data.id))
    .orderBy(desc(wcdSnapshots.checkedAt));

  res.json(snapshots.map((s) => ({ ...s, checkedAt: s.checkedAt.toISOString() })));
});

// GET /wcd/snapshots/:snapshotId/diff
router.get("/snapshots/:snapshotId/diff", async (req, res) => {
  const parsed = GetWcdSnapshotDiffParams.safeParse({ snapshotId: Number(req.params.snapshotId) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid snapshotId" }); return; }

  const [snapshot] = await db.select().from(wcdSnapshots).where(eq(wcdSnapshots.id, parsed.data.snapshotId));
  if (!snapshot) { res.status(404).json({ error: "Snapshot not found" }); return; }

  const [site] = await db.select().from(wcdSites).where(eq(wcdSites.id, snapshot.siteId));
  if (!site) { res.status(404).json({ error: "Site not found" }); return; }

  const diffHunks = snapshot.diffJson ? JSON.parse(snapshot.diffJson) : [];

  res.json({
    snapshotId: snapshot.id,
    siteId: snapshot.siteId,
    siteName: site.name,
    siteUrl: site.url,
    checkedAt: snapshot.checkedAt.toISOString(),
    changeType: snapshot.changeType,
    addedLines: snapshot.addedLines,
    removedLines: snapshot.removedLines,
    diffHunks,
  });
});

// GET /wcd/settings
router.get("/settings", async (_req, res) => {
  let [settings] = await db.select().from(wcdSettings).limit(1);
  if (!settings) {
    [settings] = await db.insert(wcdSettings).values({}).returning();
  }
  res.json({
    smtpHost: settings.smtpHost,
    smtpPort: settings.smtpPort,
    smtpUser: settings.smtpUser,
    smtpFrom: settings.smtpFrom,
    alertsEnabled: settings.alertsEnabled,
  });
});

// PUT /wcd/settings
router.put("/settings", async (req, res) => {
  const parsed = UpdateWcdSettingsBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  let [existing] = await db.select().from(wcdSettings).limit(1);
  if (!existing) {
    [existing] = await db.insert(wcdSettings).values({}).returning();
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.smtpHost !== undefined) updateData.smtpHost = parsed.data.smtpHost;
  if (parsed.data.smtpPort !== undefined) updateData.smtpPort = parsed.data.smtpPort;
  if (parsed.data.smtpUser !== undefined) updateData.smtpUser = parsed.data.smtpUser;
  if (parsed.data.smtpPassword !== undefined) updateData.smtpPassword = parsed.data.smtpPassword;
  if (parsed.data.smtpFrom !== undefined) updateData.smtpFrom = parsed.data.smtpFrom;
  if (parsed.data.alertsEnabled !== undefined) updateData.alertsEnabled = parsed.data.alertsEnabled;

  const [updated] = await db.update(wcdSettings).set(updateData).where(eq(wcdSettings.id, existing.id)).returning();

  res.json({
    smtpHost: updated.smtpHost,
    smtpPort: updated.smtpPort,
    smtpUser: updated.smtpUser,
    smtpFrom: updated.smtpFrom,
    alertsEnabled: updated.alertsEnabled,
  });
});

export default router;
