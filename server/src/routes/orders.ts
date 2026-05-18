import { Router } from "express";
import { z } from "zod";
import { authenticate, requireRole } from "../auth.js";
import { prisma } from "../db.js";
import { findTruckConflicts, summarizeFulfilment } from "../lib/conflicts.js";
import { ORDER_STATUSES } from "../lib/enums.js";

export const ordersRouter = Router();
ordersRouter.use(authenticate);

const orderInclude = {
  project: { select: { id: true, code: true, name: true } },
  mix: { select: { id: true, code: true, name: true, strengthClass: true } },
  createdBy: { select: { id: true, name: true } },
  assignments: {
    include: { truck: { select: { id: true, code: true, name: true } } },
    orderBy: { sequence: "asc" as const },
  },
};

function decorate<T extends { quantityM3: number; assignments: { loadM3: number }[] }>(
  order: T,
) {
  return { ...order, fulfilment: summarizeFulfilment(order.quantityM3, order.assignments) };
}

// ---- List ----
ordersRouter.get("/", async (req, res) => {
  const { date, status, projectId } = req.query;
  const where: Record<string, unknown> = {};

  if (typeof date === "string" && date) {
    const day = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(day.getTime())) {
      return res.status(400).json({ error: "Invalid date" });
    }
    const next = new Date(day);
    next.setUTCDate(next.getUTCDate() + 1);
    where.pourDate = { gte: day, lt: next };
  }
  if (typeof status === "string" && status) where.status = status;
  if (typeof projectId === "string" && projectId) where.projectId = projectId;

  const orders = await prisma.concreteOrder.findMany({
    where,
    include: orderInclude,
    orderBy: [{ pourDate: "asc" }, { windowStart: "asc" }],
  });
  res.json(orders.map(decorate));
});

// ---- Detail ----
ordersRouter.get("/:id", async (req, res) => {
  const order = await prisma.concreteOrder.findUnique({
    where: { id: req.params.id },
    include: orderInclude,
  });
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json(decorate(order));
});

// ---- Create ----
const createSchema = z
  .object({
    projectId: z.string().min(1),
    mixId: z.string().min(1),
    quantityM3: z.number().positive().max(2000),
    windowStart: z.string().datetime(),
    windowEnd: z.string().datetime(),
    deliverySite: z.string().min(1).max(200),
    pumpRequired: z.boolean().optional(),
    status: z.enum(ORDER_STATUSES).optional(),
    notes: z.string().max(1000).optional().nullable(),
  })
  .refine((d) => new Date(d.windowStart) < new Date(d.windowEnd), {
    message: "windowStart must be before windowEnd",
    path: ["windowEnd"],
  });

ordersRouter.post("/", requireRole("REQUESTER"), async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues });
  }
  const data = parsed.data;

  const [project, mix] = await Promise.all([
    prisma.project.findUnique({ where: { id: data.projectId } }),
    prisma.concreteMix.findUnique({ where: { id: data.mixId } }),
  ]);
  if (!project) return res.status(400).json({ error: "Unknown project" });
  if (!mix) return res.status(400).json({ error: "Unknown concrete mix" });

  const start = new Date(data.windowStart);
  const order = await prisma.$transaction(async (tx) => {
    const count = await tx.concreteOrder.count();
    const code = `ORD-${String(count + 1).padStart(4, "0")}`;
    return tx.concreteOrder.create({
      data: {
        code,
        projectId: data.projectId,
        mixId: data.mixId,
        quantityM3: data.quantityM3,
        pourDate: new Date(
          Date.UTC(
            start.getUTCFullYear(),
            start.getUTCMonth(),
            start.getUTCDate(),
          ),
        ),
        windowStart: start,
        windowEnd: new Date(data.windowEnd),
        deliverySite: data.deliverySite,
        pumpRequired: data.pumpRequired ?? false,
        status: data.status ?? "REQUESTED",
        notes: data.notes ?? null,
        createdById: req.user!.id,
      },
      include: orderInclude,
    });
  });
  res.status(201).json(decorate(order));
});

// ---- Update / status change ----
const patchSchema = z.object({
  quantityM3: z.number().positive().max(2000).optional(),
  windowStart: z.string().datetime().optional(),
  windowEnd: z.string().datetime().optional(),
  deliverySite: z.string().min(1).max(200).optional(),
  pumpRequired: z.boolean().optional(),
  status: z.enum(ORDER_STATUSES).optional(),
  notes: z.string().max(1000).optional().nullable(),
});

ordersRouter.patch("/:id", requireRole("REQUESTER"), async (req, res) => {
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues });
  }
  const existing = await prisma.concreteOrder.findUnique({
    where: { id: req.params.id },
  });
  if (!existing) return res.status(404).json({ error: "Order not found" });

  const d = parsed.data;
  const nextStart = d.windowStart ? new Date(d.windowStart) : existing.windowStart;
  const nextEnd = d.windowEnd ? new Date(d.windowEnd) : existing.windowEnd;
  if (nextStart >= nextEnd) {
    return res.status(400).json({ error: "windowStart must be before windowEnd" });
  }

  const order = await prisma.concreteOrder.update({
    where: { id: req.params.id },
    data: {
      ...(d.quantityM3 !== undefined ? { quantityM3: d.quantityM3 } : {}),
      ...(d.windowStart ? { windowStart: nextStart } : {}),
      ...(d.windowEnd ? { windowEnd: nextEnd } : {}),
      ...(d.deliverySite ? { deliverySite: d.deliverySite } : {}),
      ...(d.pumpRequired !== undefined ? { pumpRequired: d.pumpRequired } : {}),
      ...(d.status ? { status: d.status } : {}),
      ...(d.notes !== undefined ? { notes: d.notes } : {}),
    },
    include: orderInclude,
  });
  res.json(decorate(order));
});

ordersRouter.post("/:id/cancel", requireRole("REQUESTER"), async (req, res) => {
  try {
    const order = await prisma.concreteOrder.update({
      where: { id: req.params.id },
      data: { status: "CANCELLED" },
      include: orderInclude,
    });
    res.json(decorate(order));
  } catch {
    res.status(404).json({ error: "Order not found" });
  }
});

// ---- Truck assignments ----
const assignSchema = z
  .object({
    truckId: z.string().min(1),
    start: z.string().datetime(),
    end: z.string().datetime(),
    loadM3: z.number().positive().max(100),
    sequence: z.number().int().positive().optional(),
  })
  .refine((d) => new Date(d.start) < new Date(d.end), {
    message: "start must be before end",
    path: ["end"],
  });

ordersRouter.post(
  "/:id/assignments",
  requireRole("DISPATCHER"),
  async (req, res) => {
    const parsed = assignSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues });
    }
    const { truckId, start, end, loadM3, sequence } = parsed.data;

    const [order, truck] = await Promise.all([
      prisma.concreteOrder.findUnique({
        where: { id: req.params.id },
        include: { assignments: true },
      }),
      prisma.truck.findUnique({ where: { id: truckId } }),
    ]);
    if (!order) return res.status(404).json({ error: "Order not found" });
    if (!truck || !truck.active) {
      return res.status(400).json({ error: "Unknown or inactive truck" });
    }

    const conflicts = await findTruckConflicts({
      truckId,
      start: new Date(start),
      end: new Date(end),
      excludeOrderId: order.id,
    });
    if (conflicts.length > 0) {
      return res.status(409).json({
        error: "Truck is already booked in this time window",
        conflicts,
      });
    }

    const nextSeq =
      sequence ??
      order.assignments.reduce((m, a) => Math.max(m, a.sequence), 0) + 1;

    await prisma.truckAssignment.create({
      data: {
        orderId: order.id,
        truckId,
        start: new Date(start),
        end: new Date(end),
        loadM3,
        sequence: nextSeq,
      },
    });

    const updated = await prisma.concreteOrder.findUnique({
      where: { id: order.id },
      include: orderInclude,
    });
    res.status(201).json(decorate(updated!));
  },
);

ordersRouter.delete(
  "/:id/assignments/:assignmentId",
  requireRole("DISPATCHER"),
  async (req, res) => {
    try {
      await prisma.truckAssignment.delete({
        where: { id: req.params.assignmentId },
      });
    } catch {
      return res.status(404).json({ error: "Assignment not found" });
    }
    const updated = await prisma.concreteOrder.findUnique({
      where: { id: req.params.id },
      include: orderInclude,
    });
    if (!updated) return res.status(404).json({ error: "Order not found" });
    res.json(decorate(updated));
  },
);
