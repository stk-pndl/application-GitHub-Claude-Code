import { Router } from "express";
import { authenticate } from "../auth.js";
import { prisma } from "../db.js";
import { summarizeFulfilment } from "../lib/conflicts.js";

export const scheduleRouter = Router();
scheduleRouter.use(authenticate);

// Day schedule for the timeline visualisation: every active truck as a row,
// with the assignments that overlap the selected day, plus the day's orders.
scheduleRouter.get("/", async (req, res) => {
  const dateStr = typeof req.query.date === "string" ? req.query.date : "";
  const day = new Date(`${dateStr}T00:00:00.000Z`);
  if (!dateStr || Number.isNaN(day.getTime())) {
    return res.status(400).json({ error: "Provide ?date=YYYY-MM-DD" });
  }
  const next = new Date(day);
  next.setUTCDate(next.getUTCDate() + 1);

  const [trucks, orders] = await Promise.all([
    prisma.truck.findMany({
      where: { active: true },
      orderBy: { code: "asc" },
      include: {
        assignments: {
          where: { start: { lt: next }, end: { gt: day } },
          orderBy: { start: "asc" },
          include: {
            order: {
              select: {
                id: true,
                code: true,
                project: { select: { code: true, name: true } },
                mix: { select: { code: true, strengthClass: true } },
              },
            },
          },
        },
      },
    }),
    prisma.concreteOrder.findMany({
      where: { pourDate: { gte: day, lt: next } },
      orderBy: { windowStart: "asc" },
      include: {
        project: { select: { code: true, name: true } },
        mix: { select: { code: true, strengthClass: true } },
        assignments: true,
      },
    }),
  ]);

  res.json({
    date: dateStr,
    trucks: trucks.map((t) => ({
      id: t.id,
      code: t.code,
      name: t.name,
      capacityM3: t.capacityM3,
      type: t.type,
      assignments: t.assignments.map((a) => ({
        id: a.id,
        orderId: a.orderId,
        orderCode: a.order.code,
        projectCode: a.order.project.code,
        projectName: a.order.project.name,
        mix: a.order.mix.strengthClass,
        start: a.start.toISOString(),
        end: a.end.toISOString(),
        loadM3: a.loadM3,
        sequence: a.sequence,
      })),
    })),
    orders: orders.map((o) => ({
      id: o.id,
      code: o.code,
      projectCode: o.project.code,
      projectName: o.project.name,
      mix: o.mix.strengthClass,
      quantityM3: o.quantityM3,
      windowStart: o.windowStart.toISOString(),
      windowEnd: o.windowEnd.toISOString(),
      deliverySite: o.deliverySite,
      pumpRequired: o.pumpRequired,
      status: o.status,
      fulfilment: summarizeFulfilment(o.quantityM3, o.assignments),
    })),
  });
});
