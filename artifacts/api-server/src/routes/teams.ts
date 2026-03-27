import { Router } from "express";
import { db } from "@workspace/db";
import { teamsTable, teamMembersTable, usersTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = req.user!;
    let teams;
    if (user.role === "admin") {
      teams = await db.select({
        id: teamsTable.id,
        name: teamsTable.name,
        sport: teamsTable.sport,
        captainId: teamsTable.captainId,
        captainName: usersTable.name,
        createdAt: teamsTable.createdAt,
      }).from(teamsTable)
        .leftJoin(usersTable, eq(teamsTable.captainId, usersTable.id));
    } else {
      const memberTeamIds = await db.select({ teamId: teamMembersTable.teamId })
        .from(teamMembersTable)
        .where(eq(teamMembersTable.userId, user.id));

      const idsFromMembership = memberTeamIds.map(m => m.teamId);
      const captainTeams = await db.select({
        id: teamsTable.id,
        name: teamsTable.name,
        sport: teamsTable.sport,
        captainId: teamsTable.captainId,
        captainName: usersTable.name,
        createdAt: teamsTable.createdAt,
      }).from(teamsTable)
        .leftJoin(usersTable, eq(teamsTable.captainId, usersTable.id))
        .where(eq(teamsTable.captainId, user.id));

      teams = captainTeams;
      if (idsFromMembership.length > 0) {
        const memberTeams = await db.select({
          id: teamsTable.id,
          name: teamsTable.name,
          sport: teamsTable.sport,
          captainId: teamsTable.captainId,
          captainName: usersTable.name,
          createdAt: teamsTable.createdAt,
        }).from(teamsTable)
          .leftJoin(usersTable, eq(teamsTable.captainId, usersTable.id));
        const captainIds = new Set(captainTeams.map(t => t.id));
        for (const t of memberTeams) {
          if (idsFromMembership.includes(t.id) && !captainIds.has(t.id)) {
            teams.push(t);
          }
        }
      }
    }

    const result = await Promise.all(teams.map(async t => {
      const members = await db.select({ count: count() }).from(teamMembersTable).where(eq(teamMembersTable.teamId, t.id));
      return {
        id: t.id,
        name: t.name,
        sport: t.sport,
        captainId: t.captainId,
        captainName: t.captainName ?? null,
        memberCount: Number(members[0].count),
        createdAt: t.createdAt.toISOString(),
      };
    }));

    res.json(result);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = req.user!;
    const { name, sport } = req.body as { name: string; sport: string };
    if (!name || !sport) {
      res.status(400).json({ error: "Name and sport are required" });
      return;
    }
    const [team] = await db.insert(teamsTable).values({ name, sport, captainId: user.id }).returning();
    await db.insert(teamMembersTable).values({ teamId: team.id, userId: user.id });
    res.status(201).json({
      id: team.id,
      name: team.name,
      sport: team.sport,
      captainId: team.captainId,
      captainName: user.name,
      memberCount: 1,
      createdAt: team.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
