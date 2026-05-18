export const ROLES = ["ADMIN", "DISPATCHER", "REQUESTER", "VIEWER"] as const;
export type Role = (typeof ROLES)[number];

export const ORDER_STATUSES = [
  "DRAFT",
  "REQUESTED",
  "CONFIRMED",
  "IN_PROGRESS",
  "DELIVERED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PROJECT_STATUSES = ["ACTIVE", "ON_HOLD", "CLOSED"] as const;
export const TRUCK_TYPES = ["MIXER", "PUMP", "TIPPER"] as const;

// Role hierarchy for permission checks (higher number = more capable).
const RANK: Record<Role, number> = {
  VIEWER: 0,
  REQUESTER: 1,
  DISPATCHER: 2,
  ADMIN: 3,
};

export function roleAtLeast(role: string, min: Role): boolean {
  const r = RANK[role as Role];
  return r !== undefined && r >= RANK[min];
}
