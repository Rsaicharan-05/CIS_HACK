import { Router } from "express";
import { db } from "@workspace/db";
import { bookingsTable, facilitiesTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = req.user!;
    let rows;
    if (user.role === "admin") {
      rows = await db.select({
        id: bookingsTable.id,
        userId: bookingsTable.userId,
        facilityId: bookingsTable.facilityId,
        date: bookingsTable.date,
        startTime: bookingsTable.startTime,
        endTime: bookingsTable.endTime,
        status: bookingsTable.status,
        purpose: bookingsTable.purpose,
        createdAt: bookingsTable.createdAt,
        facilityName: facilitiesTable.name,
        userEmail: usersTable.email,
        userName: usersTable.name,
      }).from(bookingsTable)
        .leftJoin(facilitiesTable, eq(bookingsTable.facilityId, facilitiesTable.id))
        .leftJoin(usersTable, eq(bookingsTable.userId, usersTable.id))
        .orderBy(bookingsTable.createdAt);
    } else {
      rows = await db.select({
        id: bookingsTable.id,
        userId: bookingsTable.userId,
        facilityId: bookingsTable.facilityId,
        date: bookingsTable.date,
        startTime: bookingsTable.startTime,
        endTime: bookingsTable.endTime,
        status: bookingsTable.status,
        purpose: bookingsTable.purpose,
        createdAt: bookingsTable.createdAt,
        facilityName: facilitiesTable.name,
        userEmail: usersTable.email,
        userName: usersTable.name,
      }).from(bookingsTable)
        .leftJoin(facilitiesTable, eq(bookingsTable.facilityId, facilitiesTable.id))
        .leftJoin(usersTable, eq(bookingsTable.userId, usersTable.id))
        .where(eq(bookingsTable.userId, user.id))
        .orderBy(bookingsTable.createdAt);
    }
    res.json(rows.map(r => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      facilityName: r.facilityName ?? null,
      userEmail: r.userEmail ?? null,
      userName: r.userName ?? null,
    })));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = req.user!;
    const { facilityId, date, startTime, endTime, purpose } = req.body as {
      facilityId: number; date: string; startTime: string; endTime: string; purpose?: string;
    };

    const conflicts = await db.select().from(bookingsTable).where(
      and(
        eq(bookingsTable.facilityId, facilityId),
        eq(bookingsTable.date, date),
        eq(bookingsTable.status, "approved"),
      )
    );

    const hasConflict = conflicts.some(b =>
      !(endTime <= b.startTime || startTime >= b.endTime)
    );

    if (hasConflict) {
      res.status(409).json({ error: "This time slot is already booked" });
      return;
    }

    const pendingConflicts = await db.select().from(bookingsTable).where(
      and(
        eq(bookingsTable.facilityId, facilityId),
        eq(bookingsTable.date, date),
        eq(bookingsTable.status, "pending"),
      )
    );

    const hasPendingConflict = pendingConflicts.some(b =>
      !(endTime <= b.startTime || startTime >= b.endTime)
    );

    if (hasPendingConflict) {
      res.status(409).json({ error: "A pending booking exists for this time slot" });
      return;
    }

    const [booking] = await db.insert(bookingsTable).values({
      userId: user.id,
      facilityId,
      date,
      startTime,
      endTime,
      purpose: purpose ?? null,
    }).returning();

    res.status(201).json({
      id: booking.id,
      userId: booking.userId,
      facilityId: booking.facilityId,
      date: booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
      status: booking.status,
      purpose: booking.purpose ?? null,
      facilityName: null,
      userEmail: null,
      userName: null,
      createdAt: booking.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const rows = await db.select({
      id: bookingsTable.id,
      userId: bookingsTable.userId,
      facilityId: bookingsTable.facilityId,
      date: bookingsTable.date,
      startTime: bookingsTable.startTime,
      endTime: bookingsTable.endTime,
      status: bookingsTable.status,
      purpose: bookingsTable.purpose,
      createdAt: bookingsTable.createdAt,
      facilityName: facilitiesTable.name,
      userEmail: usersTable.email,
      userName: usersTable.name,
    }).from(bookingsTable)
      .leftJoin(facilitiesTable, eq(bookingsTable.facilityId, facilitiesTable.id))
      .leftJoin(usersTable, eq(bookingsTable.userId, usersTable.id))
      .where(eq(bookingsTable.id, id));

    if (!rows.length) { res.status(404).json({ error: "Booking not found" }); return; }
    const r = rows[0];
    res.json({ ...r, createdAt: r.createdAt.toISOString(), facilityName: r.facilityName ?? null, userEmail: r.userEmail ?? null, userName: r.userName ?? null });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const user = req.user!;
    const bookings = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
    if (!bookings.length) { res.status(404).json({ error: "Booking not found" }); return; }
    if (bookings[0].userId !== user.id && user.role !== "admin") {
      res.status(403).json({ error: "Forbidden" }); return;
    }
    await db.update(bookingsTable).set({ status: "cancelled" }).where(eq(bookingsTable.id, id));
    res.json({ message: "Booking cancelled" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id/approve", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [booking] = await db.update(bookingsTable).set({ status: "approved" }).where(eq(bookingsTable.id, id)).returning();
    if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }
    res.json({
      id: booking.id, userId: booking.userId, facilityId: booking.facilityId, date: booking.date,
      startTime: booking.startTime, endTime: booking.endTime, status: booking.status, purpose: booking.purpose ?? null,
      facilityName: null, userEmail: null, userName: null, createdAt: booking.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id/reject", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [booking] = await db.update(bookingsTable).set({ status: "rejected" }).where(eq(bookingsTable.id, id)).returning();
    if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }
    res.json({
      id: booking.id, userId: booking.userId, facilityId: booking.facilityId, date: booking.date,
      startTime: booking.startTime, endTime: booking.endTime, status: booking.status, purpose: booking.purpose ?? null,
      facilityName: null, userEmail: null, userName: null, createdAt: booking.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
