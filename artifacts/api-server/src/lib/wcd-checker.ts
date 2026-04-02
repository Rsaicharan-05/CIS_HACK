import axios from "axios";
import * as Diff from "diff";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { db } from "@workspace/db";
import { wcdSites, wcdSnapshots, wcdSettings } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

export interface DiffHunk {
  type: "added" | "removed" | "unchanged";
  content: string;
}

export interface CheckResult {
  siteId: number;
  snapshotId: number | null;
  changed: boolean;
  changeType: "minor" | "major" | null;
  addedLines: number;
  removedLines: number;
  emailSent: boolean;
  error: string | null;
}

function hashContent(content: string): string {
  return crypto.createHash("sha256").update(content).digest("hex");
}

function classifyChange(addedLines: number, removedLines: number, content: string): "minor" | "major" {
  const totalChanged = addedLines + removedLines;
  const majorKeywords = ["price", "sale", "urgent", "breaking", "alert", "warning", "error", "update", "new", "launch", "release", "deadline", "critical", "important"];
  const lowerContent = content.toLowerCase();
  const hasKeyword = majorKeywords.some((kw) => lowerContent.includes(kw));

  if (totalChanged >= 20 || hasKeyword) return "major";
  return "minor";
}

function buildDiffHunks(oldText: string, newText: string): DiffHunk[] {
  const changes = Diff.diffLines(oldText, newText);
  const hunks: DiffHunk[] = [];
  for (const part of changes) {
    if (part.added) {
      hunks.push({ type: "added", content: part.value });
    } else if (part.removed) {
      hunks.push({ type: "removed", content: part.value });
    } else {
      const lines = part.value.split("\n").filter((l) => l !== "");
      if (lines.length > 0) {
        const preview = lines.slice(0, 3).join("\n");
        hunks.push({ type: "unchanged", content: preview + (lines.length > 3 ? `\n... (${lines.length - 3} more lines)` : "") });
      }
    }
  }
  return hunks;
}

async function sendAlertEmail(
  to: string,
  siteName: string,
  siteUrl: string,
  addedLines: number,
  removedLines: number,
): Promise<boolean> {
  try {
    const [settings] = await db.select().from(wcdSettings).limit(1);
    if (!settings || !settings.alertsEnabled || !settings.smtpUser || !settings.smtpPassword) {
      return false;
    }

    const transporter = nodemailer.createTransport({
      host: settings.smtpHost,
      port: settings.smtpPort,
      secure: settings.smtpPort === 465,
      auth: {
        user: settings.smtpUser,
        pass: settings.smtpPassword,
      },
    });

    await transporter.sendMail({
      from: settings.smtpFrom || settings.smtpUser,
      to,
      subject: `[WCD Alert] Major change detected on ${siteName}`,
      html: `
        <h2>Major Change Detected</h2>
        <p>A major change was detected on <strong>${siteName}</strong>.</p>
        <p>URL: <a href="${siteUrl}">${siteUrl}</a></p>
        <ul>
          <li>Added lines: ${addedLines}</li>
          <li>Removed lines: ${removedLines}</li>
        </ul>
        <p>Log in to your WCD dashboard to view the full diff.</p>
      `,
    });
    return true;
  } catch {
    return false;
  }
}

export async function checkSite(siteId: number): Promise<CheckResult> {
  const [site] = await db.select().from(wcdSites).where(eq(wcdSites.id, siteId));
  if (!site) {
    return { siteId, snapshotId: null, changed: false, changeType: null, addedLines: 0, removedLines: 0, emailSent: false, error: "Site not found" };
  }

  let html = "";
  try {
    const response = await axios.get(site.url, {
      timeout: 15000,
      headers: { "User-Agent": "WCD-Bot/1.0 (Website Change Detector)" },
      maxContentLength: 5 * 1024 * 1024,
    });
    html = typeof response.data === "string" ? response.data : JSON.stringify(response.data);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    await db.insert(wcdSnapshots).values({
      siteId,
      content: "",
      contentHash: "",
      changeType: null,
      addedLines: 0,
      removedLines: 0,
      diffJson: null,
      hasError: true,
      errorMessage: errorMsg,
    });
    await db.update(wcdSites).set({ status: "error", lastCheckedAt: new Date() }).where(eq(wcdSites.id, siteId));
    return { siteId, snapshotId: null, changed: false, changeType: null, addedLines: 0, removedLines: 0, emailSent: false, error: errorMsg };
  }

  const newHash = hashContent(html);

  const [previousSnapshot] = await db
    .select()
    .from(wcdSnapshots)
    .where(eq(wcdSnapshots.siteId, siteId))
    .orderBy(desc(wcdSnapshots.checkedAt))
    .limit(1);

  if (!previousSnapshot || previousSnapshot.contentHash === "") {
    const [newSnap] = await db.insert(wcdSnapshots).values({
      siteId,
      content: html,
      contentHash: newHash,
      changeType: null,
      addedLines: 0,
      removedLines: 0,
      diffJson: null,
      hasError: false,
      errorMessage: null,
    }).returning();

    await db.update(wcdSites).set({
      status: "unchanged",
      lastCheckedAt: new Date(),
    }).where(eq(wcdSites.id, siteId));

    return { siteId, snapshotId: newSnap.id, changed: false, changeType: null, addedLines: 0, removedLines: 0, emailSent: false, error: null };
  }

  if (previousSnapshot.contentHash === newHash) {
    await db.update(wcdSites).set({ lastCheckedAt: new Date() }).where(eq(wcdSites.id, siteId));
    return { siteId, snapshotId: previousSnapshot.id, changed: false, changeType: null, addedLines: 0, removedLines: 0, emailSent: false, error: null };
  }

  const hunks = buildDiffHunks(previousSnapshot.content, html);
  const addedLines = hunks.filter((h) => h.type === "added").reduce((acc, h) => acc + h.content.split("\n").length, 0);
  const removedLines = hunks.filter((h) => h.type === "removed").reduce((acc, h) => acc + h.content.split("\n").length, 0);
  const changeType = classifyChange(addedLines, removedLines, html);
  const diffJson = JSON.stringify(hunks);

  const [newSnap] = await db.insert(wcdSnapshots).values({
    siteId,
    content: html,
    contentHash: newHash,
    changeType,
    addedLines,
    removedLines,
    diffJson,
    hasError: false,
    errorMessage: null,
  }).returning();

  const newStatus = changeType === "major" ? "changed_major" : "changed_minor";
  await db.update(wcdSites).set({
    status: newStatus,
    lastCheckedAt: new Date(),
    lastChangeAt: new Date(),
    lastChangeType: changeType,
  }).where(eq(wcdSites.id, siteId));

  let emailSent = false;
  if (changeType === "major" && site.alertEmail) {
    emailSent = await sendAlertEmail(site.alertEmail, site.name, site.url, addedLines, removedLines);
  }

  return { siteId, snapshotId: newSnap.id, changed: true, changeType, addedLines, removedLines, emailSent, error: null };
}
