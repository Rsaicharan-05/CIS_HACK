import { pgTable, serial, timestamp, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tournamentsTable } from "./tournaments";
import { teamsTable } from "./teams";

export const fixtureStatusEnum = pgEnum("fixture_status", ["scheduled", "ongoing", "completed"]);

export const fixturesTable = pgTable("fixtures", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournamentsTable.id),
  homeTeamId: integer("home_team_id").notNull().references(() => teamsTable.id),
  awayTeamId: integer("away_team_id").notNull().references(() => teamsTable.id),
  round: integer("round").notNull(),
  scheduledDate: integer("scheduled_date"),
  homeScore: integer("home_score"),
  awayScore: integer("away_score"),
  winnerId: integer("winner_id").references(() => teamsTable.id),
  status: fixtureStatusEnum("status").notNull().default("scheduled"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const tournamentTeamsTable = pgTable("tournament_teams", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournamentsTable.id),
  teamId: integer("team_id").notNull().references(() => teamsTable.id),
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
});

export const insertFixtureSchema = createInsertSchema(fixturesTable).omit({ id: true, createdAt: true });
export type InsertFixture = z.infer<typeof insertFixtureSchema>;
export type Fixture = typeof fixturesTable.$inferSelect;
