import { Router } from "express";
import { db } from "@workspace/db";
import { facilitiesTable, bookingsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const facilities = await db.select().from(facilitiesTable).orderBy(facilitiesTable.id);
    res.json(facilities.map(f => ({
      id: f.id,
      name: f.name,
      type: f.type,
      description: f.description,
      location: f.location,
      capacity: f.capacity,
      pricePerHour: Number(f.pricePerHour),
      imageUrl: f.imageUrl ?? null,
      isActive: f.isActive,
      createdAt: f.createdAt.toISOString(),
    })));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAdmin, async (req, res) => {
  try {
    const { name, type, description, location, capacity, pricePerHour, imageUrl, isActive } = req.body;
    const [facility] = await db.insert(facilitiesTable).values({
      name, type, description, location, capacity, pricePerHour: String(pricePerHour), imageUrl: imageUrl ?? null, isActive: isActive ?? true,
    }).returning();
    res.status(201).json({
      id: facility.id, name: facility.name, type: facility.type, description: facility.description,
      location: facility.location, capacity: facility.capacity, pricePerHour: Number(facility.pricePerHour),
      imageUrl: facility.imageUrl ?? null, isActive: facility.isActive, createdAt: facility.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const facilities = await db.select().from(facilitiesTable).where(eq(facilitiesTable.id, id));
    if (!facilities.length) { res.status(404).json({ error: "Facility not found" }); return; }
    const f = facilities[0];
    res.json({
      id: f.id, name: f.name, type: f.type, description: f.description, location: f.location,
      capacity: f.capacity, pricePerHour: Number(f.pricePerHour), imageUrl: f.imageUrl ?? null,
      isActive: f.isActive, createdAt: f.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { name, type, description, location, capacity, pricePerHour, imageUrl, isActive } = req.body;
    const [facility] = await db.update(facilitiesTable).set({
      name, type, description, location, capacity, pricePerHour: String(pricePerHour), imageUrl: imageUrl ?? null, isActive: isActive ?? true,
    }).where(eq(facilitiesTable.id, id)).returning();
    if (!facility) { res.status(404).json({ error: "Facility not found" }); return; }
    res.json({
      id: facility.id, name: facility.name, type: facility.type, description: facility.description,
      location: facility.location, capacity: facility.capacity, pricePerHour: Number(facility.pricePerHour),
      imageUrl: facility.imageUrl ?? null, isActive: facility.isActive, createdAt: facility.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(facilitiesTable).where(eq(facilitiesTable.id, id));
    res.json({ message: "Facility deleted successfully" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id/availability", async (req, res) => {
  try {
    const facilityId = parseInt(req.params.id, 10);
    const date = req.query.date as string;
    if (!date) { res.status(400).json({ error: "Date is required" }); return; }

    const bookings = await db.select().from(bookingsTable).where(
      and(
        eq(bookingsTable.facilityId, facilityId),
        eq(bookingsTable.date, date),
        eq(bookingsTable.status, "approved"),
      )
    );

    const slots: Array<{ startTime: string; endTime: string; isBooked: boolean }> = [];
    for (let hour = 8; hour < 22; hour++) {
      const startTime = `${String(hour).padStart(2, "0")}:00`;
      const endTime = `${String(hour + 1).padStart(2, "0")}:00`;
      const isBooked = bookings.some(b => b.startTime <= startTime && b.endTime >= endTime);
      slots.push({ startTime, endTime, isBooked });
    }
    res.json(slots);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
