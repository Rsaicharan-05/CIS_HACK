import { Router } from "express";
import { db } from "@workspace/db";
import { fixturesTable, teamsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../lib/auth.js";

const router = Router();

router.patch("/:id/result", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { homeScore, awayScore } = req.body as { homeScore: number; awayScore: number };

    const fixtures = await db.select().from(fixturesTable).where(eq(fixturesTable.id, id));
    if (!fixtures.length) { res.status(404).json({ error: "Fixture not found" }); return; }
    const fixture = fixtures[0];

    let winnerId: number | null = null;
    if (homeScore > awayScore) winnerId = fixture.homeTeamId;
    else if (awayScore > homeScore) winnerId = fixture.awayTeamId;

    const [updated] = await db.update(fixturesTable).set({
      homeScore,
      awayScore,
      winnerId,
      status: "completed",
    }).where(eq(fixturesTable.id, id)).returning();

    const teams = await db.select({ id: teamsTable.id, name: teamsTable.name }).from(teamsTable);
    const teamMap = new Map(teams.map(t => [t.id, t.name]));

    res.json({
      id: updated.id, tournamentId: updated.tournamentId,
      homeTeamId: updated.homeTeamId, awayTeamId: updated.awayTeamId,
      homeTeamName: teamMap.get(updated.homeTeamId) ?? null,
      awayTeamName: teamMap.get(updated.awayTeamId) ?? null,
      round: updated.round, scheduledDate: null,
      homeScore: updated.homeScore ?? null, awayScore: updated.awayScore ?? null,
      winnerId: updated.winnerId ?? null, status: updated.status,
      createdAt: updated.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
