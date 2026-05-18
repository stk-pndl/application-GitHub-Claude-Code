import { Router } from "express";
import { z } from "zod";
import { authenticate, requireRole } from "../auth.js";
import { prisma } from "../db.js";
import { PROJECT_STATUSES } from "../lib/enums.js";

export const projectsRouter = Router();
projectsRouter.use(authenticate);

projectsRouter.get("/", async (_req, res) => {
  const projects = await prisma.project.findMany({
    orderBy: { code: "asc" },
  });
  res.json(projects);
});

const upsertSchema = z.object({
  code: z.string().min(1).max(40),
  name: z.string().min(1).max(200),
  client: z.string().max(200).optional().nullable(),
  site: z.string().max(200).optional().nullable(),
  status: z.enum(PROJECT_STATUSES).optional(),
});

projectsRouter.post("/", requireRole("DISPATCHER"), async (req, res) => {
  const parsed = upsertSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues });
  }
  const existing = await prisma.project.findUnique({
    where: { code: parsed.data.code },
  });
  if (existing) {
    return res.status(409).json({ error: "Project code already exists" });
  }
  const project = await prisma.project.create({ data: parsed.data });
  res.status(201).json(project);
});

projectsRouter.patch("/:id", requireRole("DISPATCHER"), async (req, res) => {
  const parsed = upsertSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues });
  }
  try {
    const project = await prisma.project.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(project);
  } catch {
    res.status(404).json({ error: "Project not found" });
  }
});
