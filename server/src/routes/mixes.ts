import { Router } from "express";
import { z } from "zod";
import { authenticate, requireRole } from "../auth.js";
import { prisma } from "../db.js";

export const mixesRouter = Router();
mixesRouter.use(authenticate);

mixesRouter.get("/", async (_req, res) => {
  const mixes = await prisma.concreteMix.findMany({ orderBy: { code: "asc" } });
  res.json(mixes);
});

const upsertSchema = z.object({
  code: z.string().min(1).max(40),
  name: z.string().min(1).max(200),
  strengthClass: z.string().min(1).max(40),
  slump: z.string().max(40).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  active: z.boolean().optional(),
});

mixesRouter.post("/", requireRole("ADMIN"), async (req, res) => {
  const parsed = upsertSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues });
  }
  const existing = await prisma.concreteMix.findUnique({
    where: { code: parsed.data.code },
  });
  if (existing) {
    return res.status(409).json({ error: "Mix code already exists" });
  }
  const mix = await prisma.concreteMix.create({ data: parsed.data });
  res.status(201).json(mix);
});

mixesRouter.patch("/:id", requireRole("ADMIN"), async (req, res) => {
  const parsed = upsertSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues });
  }
  try {
    const mix = await prisma.concreteMix.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(mix);
  } catch {
    res.status(404).json({ error: "Mix not found" });
  }
});
