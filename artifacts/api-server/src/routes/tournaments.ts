import { Router } from "express";
import { db } from "@workspace/db";
import { tournamentsTable, tournamentTeamsTable, teamsTable, fixturesTable, usersTable, bookingsTable } from "@workspace/db";
import { eq, count, sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const tournaments = await db.select().from(tournamentsTable).orderBy(tournamentsTable.id);
    const result = await Promise.all(tournaments.map(async t => {
      const [{ cnt }] = await db.select({ cnt: count() }).from(tournamentTeamsTable).where(eq(tournamentTeamsTable.tournamentId, t.id));
      return {
        id: t.id, name: t.name, sport: t.sport, description: t.description,
        startDate: t.startDate, endDate: t.endDate, maxTeams: t.maxTeams,
        status: t.status, facilityId: t.facilityId ?? null,
        teamCount: Number(cnt), createdAt: t.createdAt.toISOString(),
      };
    }));
    res.json(result);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAdmin, async (req, res) => {
  try {
    const { name, sport, description, startDate, endDate, maxTeams, facilityId } = req.body;
    const [t] = await db.insert(tournamentsTable).values({
      name, sport, description, startDate, endDate, maxTeams, facilityId: facilityId ?? null,
    }).returning();
    res.status(201).json({
      id: t.id, name: t.name, sport: t.sport, description: t.description,
      startDate: t.startDate, endDate: t.endDate, maxTeams: t.maxTeams,
      status: t.status, facilityId: t.facilityId ?? null, teamCount: 0, createdAt: t.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const tournaments = await db.select().from(tournamentsTable).where(eq(tournamentsTable.id, id));
    if (!tournaments.length) { res.status(404).json({ error: "Tournament not found" }); return; }
    const t = tournaments[0];
    const [{ cnt }] = await db.select({ cnt: count() }).from(tournamentTeamsTable).where(eq(tournamentTeamsTable.tournamentId, id));
    res.json({
      id: t.id, name: t.name, sport: t.sport, description: t.description,
      startDate: t.startDate, endDate: t.endDate, maxTeams: t.maxTeams,
      status: t.status, facilityId: t.facilityId ?? null, teamCount: Number(cnt), createdAt: t.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:id/join", requireAuth, async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id, 10);
    const { teamId } = req.body as { teamId: number };

    const tournaments = await db.select().from(tournamentsTable).where(eq(tournamentsTable.id, tournamentId));
    if (!tournaments.length) { res.status(404).json({ error: "Tournament not found" }); return; }

    const existing = await db.select().from(tournamentTeamsTable).where(
      eq(tournamentTeamsTable.tournamentId, tournamentId)
    );
    if (existing.some(e => e.teamId === teamId)) {
      res.status(409).json({ error: "Team already joined this tournament" });
      return;
    }

    if (existing.length >= tournaments[0].maxTeams) {
      res.status(409).json({ error: "Tournament is full" });
      return;
    }

    await db.insert(tournamentTeamsTable).values({ tournamentId, teamId });
    res.json({ message: "Successfully joined tournament" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:id/generate-fixtures", requireAdmin, async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id, 10);

    const tournamentTeams = await db.select({ teamId: tournamentTeamsTable.teamId })
      .from(tournamentTeamsTable)
      .where(eq(tournamentTeamsTable.tournamentId, tournamentId));

    if (tournamentTeams.length < 2) {
      res.status(400).json({ error: "Need at least 2 teams to generate fixtures" });
      return;
    }

    await db.delete(fixturesTable).where(eq(fixturesTable.tournamentId, tournamentId));

    const teamIds = tournamentTeams.map(t => t.teamId);
    const fixtures: Array<{ tournamentId: number; homeTeamId: number; awayTeamId: number; round: number }> = [];
    let round = 1;

    for (let i = 0; i < teamIds.length; i++) {
      for (let j = i + 1; j < teamIds.length; j++) {
        fixtures.push({
          tournamentId,
          homeTeamId: teamIds[i],
          awayTeamId: teamIds[j],
          round,
        });
        if (fixtures.length % Math.ceil(teamIds.length / 2) === 0) round++;
      }
    }

    const inserted = await db.insert(fixturesTable).values(fixtures).returning();

    const teamData = await db.select({ id: teamsTable.id, name: teamsTable.name }).from(teamsTable);
    const teamMap = new Map(teamData.map(t => [t.id, t.name]));

    res.json(inserted.map(f => ({
      id: f.id, tournamentId: f.tournamentId, homeTeamId: f.homeTeamId, awayTeamId: f.awayTeamId,
      homeTeamName: teamMap.get(f.homeTeamId) ?? null, awayTeamName: teamMap.get(f.awayTeamId) ?? null,
      round: f.round, scheduledDate: null, homeScore: f.homeScore ?? null, awayScore: f.awayScore ?? null,
      winnerId: f.winnerId ?? null, status: f.status, createdAt: f.createdAt.toISOString(),
    })));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id/fixtures", async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id, 10);
    const fixtures = await db.select().from(fixturesTable).where(eq(fixturesTable.tournamentId, tournamentId)).orderBy(fixturesTable.round);

    const teamIds = [...new Set(fixtures.flatMap(f => [f.homeTeamId, f.awayTeamId]))];
    const teams = teamIds.length > 0 ? await db.select({ id: teamsTable.id, name: teamsTable.name }).from(teamsTable) : [];
    const teamMap = new Map(teams.map(t => [t.id, t.name]));

    res.json(fixtures.map(f => ({
      id: f.id, tournamentId: f.tournamentId, homeTeamId: f.homeTeamId, awayTeamId: f.awayTeamId,
      homeTeamName: teamMap.get(f.homeTeamId) ?? null, awayTeamName: teamMap.get(f.awayTeamId) ?? null,
      round: f.round, scheduledDate: null, homeScore: f.homeScore ?? null, awayScore: f.awayScore ?? null,
      winnerId: f.winnerId ?? null, status: f.status, createdAt: f.createdAt.toISOString(),
    })));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id/leaderboard", async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id, 10);
    const tournamentTeams = await db.select({ teamId: tournamentTeamsTable.teamId })
      .from(tournamentTeamsTable)
      .where(eq(tournamentTeamsTable.tournamentId, tournamentId));

    const teamIds = tournamentTeams.map(t => t.teamId);
    if (!teamIds.length) { res.json([]); return; }

    const allTeams = await db.select({ id: teamsTable.id, name: teamsTable.name }).from(teamsTable);
    const teamMap = new Map(allTeams.map(t => [t.id, t.name]));

    const fixtures = await db.select().from(fixturesTable).where(eq(fixturesTable.tournamentId, tournamentId));
    const completedFixtures = fixtures.filter(f => f.status === "completed");

    const stats = new Map<number, { played: number; won: number; lost: number; drawn: number; goalsFor: number; goalsAgainst: number; points: number }>();
    for (const id of teamIds) {
      stats.set(id, { played: 0, won: 0, lost: 0, drawn: 0, goalsFor: 0, goalsAgainst: 0, points: 0 });
    }

    for (const fixture of completedFixtures) {
      const home = stats.get(fixture.homeTeamId);
      const away = stats.get(fixture.awayTeamId);
      if (!home || !away) continue;
      const hs = fixture.homeScore ?? 0;
      const as = fixture.awayScore ?? 0;
      home.played++; away.played++;
      home.goalsFor += hs; home.goalsAgainst += as;
      away.goalsFor += as; away.goalsAgainst += hs;
      if (hs > as) { home.won++; home.points += 3; away.lost++; }
      else if (as > hs) { away.won++; away.points += 3; home.lost++; }
      else { home.drawn++; home.points++; away.drawn++; away.points++; }
    }

    const leaderboard = teamIds.map(id => ({
      teamId: id,
      teamName: teamMap.get(id) ?? "Unknown",
      ...stats.get(id)!,
    })).sort((a, b) => b.points - a.points || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst));

    res.json(leaderboard);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
