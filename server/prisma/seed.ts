import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Build a UTC datetime for "today" at a given hour:minute.
function todayAt(hours: number, minutes = 0): Date {
  const now = new Date();
  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      hours,
      minutes,
    ),
  );
}

function todayMidnight(): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

async function main() {
  // Idempotent reset of mutable data (db:reset already force-resets schema).
  await prisma.truckAssignment.deleteMany();
  await prisma.concreteOrder.deleteMany();
  await prisma.concreteMix.deleteMany();
  await prisma.truck.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("demo1234", 10);
  const users = await Promise.all(
    [
      { email: "admin@demo.test", name: "Ada Admin", role: "ADMIN" },
      { email: "dispatch@demo.test", name: "Dan Dispatch", role: "DISPATCHER" },
      { email: "requester@demo.test", name: "Rita Requester", role: "REQUESTER" },
      { email: "viewer@demo.test", name: "Vic Viewer", role: "VIEWER" },
    ].map((u) =>
      prisma.user.create({ data: { ...u, passwordHash } }),
    ),
  );
  const requester = users.find((u) => u.role === "REQUESTER")!;

  const [bridge, tower, highway] = await Promise.all([
    prisma.project.create({
      data: {
        code: "PRJ-001",
        name: "Riverside Bridge",
        client: "City Council",
        site: "Riverside, North Bank",
      },
    }),
    prisma.project.create({
      data: {
        code: "PRJ-002",
        name: "Tower A Foundation",
        client: "Skyline Developments",
        site: "12 Harbour Road",
      },
    }),
    prisma.project.create({
      data: {
        code: "PRJ-003",
        name: "Highway M4 Section 7",
        client: "National Roads",
        site: "M4 J12-J13",
      },
    }),
  ]);

  const [c2530, c3037, c3545] = await Promise.all([
    prisma.concreteMix.create({
      data: {
        code: "MIX-C2530",
        name: "Standard structural",
        strengthClass: "C25/30",
        slump: "S3",
      },
    }),
    prisma.concreteMix.create({
      data: {
        code: "MIX-C3037",
        name: "High durability",
        strengthClass: "C30/37",
        slump: "S3",
      },
    }),
    prisma.concreteMix.create({
      data: {
        code: "MIX-C3545",
        name: "Pumpable high strength",
        strengthClass: "C35/45",
        slump: "S4",
      },
    }),
  ]);

  const trucks = await Promise.all(
    [
      { code: "MX-01", name: "Mixer 1", capacityM3: 8, type: "MIXER" },
      { code: "MX-02", name: "Mixer 2", capacityM3: 8, type: "MIXER" },
      { code: "MX-03", name: "Mixer 3", capacityM3: 8, type: "MIXER" },
      { code: "MX-04", name: "Mixer 4", capacityM3: 6, type: "MIXER" },
      { code: "PMP-01", name: "Concrete pump 1", capacityM3: 0.5, type: "PUMP" },
    ].map((t) => prisma.truck.create({ data: t })),
  );
  const [mx1, mx2, mx3] = trucks;

  // Order 1 — fully covered by a 2-truck rotation.
  const order1 = await prisma.concreteOrder.create({
    data: {
      code: "ORD-0001",
      projectId: bridge.id,
      mixId: c2530.id,
      quantityM3: 16,
      pourDate: todayMidnight(),
      windowStart: todayAt(8, 0),
      windowEnd: todayAt(11, 0),
      deliverySite: "Pier 3 footing",
      pumpRequired: false,
      status: "CONFIRMED",
      createdById: requester.id,
    },
  });
  await prisma.truckAssignment.createMany({
    data: [
      {
        orderId: order1.id,
        truckId: mx1.id,
        start: todayAt(8, 0),
        end: todayAt(9, 0),
        loadM3: 8,
        sequence: 1,
      },
      {
        orderId: order1.id,
        truckId: mx2.id,
        start: todayAt(9, 0),
        end: todayAt(10, 0),
        loadM3: 8,
        sequence: 2,
      },
    ],
  });

  // Order 2 — partially covered (one more truck still needed).
  const order2 = await prisma.concreteOrder.create({
    data: {
      code: "ORD-0002",
      projectId: tower.id,
      mixId: c3037.id,
      quantityM3: 24,
      pourDate: todayMidnight(),
      windowStart: todayAt(9, 30),
      windowEnd: todayAt(13, 0),
      deliverySite: "Raft slab, grid B-D",
      pumpRequired: true,
      status: "CONFIRMED",
      createdById: requester.id,
    },
  });
  await prisma.truckAssignment.create({
    data: {
      orderId: order2.id,
      truckId: mx3.id,
      start: todayAt(10, 0),
      end: todayAt(11, 0),
      loadM3: 8,
      sequence: 1,
    },
  });

  // Order 3 — requested, no trucks assigned yet.
  await prisma.concreteOrder.create({
    data: {
      code: "ORD-0003",
      projectId: highway.id,
      mixId: c3545.id,
      quantityM3: 12,
      pourDate: todayMidnight(),
      windowStart: todayAt(13, 30),
      windowEnd: todayAt(16, 0),
      deliverySite: "Bridge deck section 7B",
      pumpRequired: true,
      status: "REQUESTED",
      createdById: requester.id,
    },
  });

  console.log("Seed complete:");
  console.log(`  users:    ${users.length} (password: demo1234)`);
  console.log("  projects: 3, mixes: 3, trucks: 5, orders: 3");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
