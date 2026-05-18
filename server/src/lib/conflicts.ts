import { prisma } from "../db.js";

export interface TruckConflict {
  assignmentId: string;
  truckId: string;
  orderId: string;
  orderCode: string;
  start: string;
  end: string;
}

// Two intervals overlap when each starts before the other ends.
export async function findTruckConflicts(params: {
  truckId: string;
  start: Date;
  end: Date;
  excludeOrderId?: string;
}): Promise<TruckConflict[]> {
  const { truckId, start, end, excludeOrderId } = params;

  const overlapping = await prisma.truckAssignment.findMany({
    where: {
      truckId,
      start: { lt: end },
      end: { gt: start },
      ...(excludeOrderId ? { orderId: { not: excludeOrderId } } : {}),
    },
    include: { order: { select: { code: true } } },
  });

  return overlapping.map((a) => ({
    assignmentId: a.id,
    truckId: a.truckId,
    orderId: a.orderId,
    orderCode: a.order.code,
    start: a.start.toISOString(),
    end: a.end.toISOString(),
  }));
}

export interface Fulfilment {
  quantityM3: number;
  assignedM3: number;
  remainingM3: number;
  fullyCovered: boolean;
}

export function summarizeFulfilment(
  quantityM3: number,
  assignments: { loadM3: number }[],
): Fulfilment {
  const assignedM3 = Number(
    assignments.reduce((sum, a) => sum + a.loadM3, 0).toFixed(2),
  );
  const remainingM3 = Number((quantityM3 - assignedM3).toFixed(2));
  return {
    quantityM3,
    assignedM3,
    remainingM3,
    fullyCovered: remainingM3 <= 0,
  };
}
