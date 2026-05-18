import { Router } from "express";
import { z } from "zod";
import { authenticate, requireRole } from "../auth.js";
import { prisma } from "../db.js";
import { TRUCK_TYPES } from "../lib/enums.js";

export const trucksRouter = Router();
trucksRouter.use(authenticate);

trucksRouter.get("/", async (_req, res) => {
  const trucks = await prisma.truck.findMany({ orderBy: { code: "asc" } });
  res.json(trucks);
});

const upsertSchema = z.object({
  code: z.string().min(1).max(40),
  name: z.string().max(120).optional().nullable(),
  capacityM3: z.number().positive().max(100),
  type: z.enum(TRUCK_TYPES).optional(),
  active: z.boolean().optional(),
});

trucksRouter.post("/", requireRole("ADMIN"), async (req, res) => {
  const parsed = upsertSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues });
  }
  const existing = await prisma.truck.findUnique({
    where: { code: parsed.data.code },
  });
  if (existing) {
    return res.status(409).json({ error: "Truck code already exists" });
  }
  const truck = await prisma.truck.create({ data: parsed.data });
  res.status(201).json(truck);
});

trucksRouter.patch("/:id", requireRole("ADMIN"), async (req, res) => {
  const parsed = upsertSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues });
  }
  try {
    const truck = await prisma.truck.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(truck);
  } catch {
    res.status(404).json({ error: "Truck not found" });
  }
});
