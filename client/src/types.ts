export interface Project {
  id: string;
  code: string;
  name: string;
  client: string | null;
  site: string | null;
  status: string;
}

export interface Mix {
  id: string;
  code: string;
  name: string;
  strengthClass: string;
  slump: string | null;
  notes: string | null;
  active: boolean;
}

export interface Truck {
  id: string;
  code: string;
  name: string | null;
  capacityM3: number;
  type: string;
  active: boolean;
}

export interface Assignment {
  id: string;
  truck: { id: string; code: string; name: string | null };
  start: string;
  end: string;
  loadM3: number;
  sequence: number;
}

export interface Fulfilment {
  quantityM3: number;
  assignedM3: number;
  remainingM3: number;
  fullyCovered: boolean;
}

export interface Order {
  id: string;
  code: string;
  project: { id: string; code: string; name: string };
  mix: { id: string; code: string; name: string; strengthClass: string };
  createdBy: { id: string; name: string };
  quantityM3: number;
  pourDate: string;
  windowStart: string;
  windowEnd: string;
  deliverySite: string;
  pumpRequired: boolean;
  status: string;
  notes: string | null;
  assignments: Assignment[];
  fulfilment: Fulfilment;
}

export interface ScheduleResponse {
  date: string;
  trucks: {
    id: string;
    code: string;
    name: string | null;
    capacityM3: number;
    type: string;
    assignments: {
      id: string;
      orderId: string;
      orderCode: string;
      projectCode: string;
      projectName: string;
      mix: string;
      start: string;
      end: string;
      loadM3: number;
      sequence: number;
    }[];
  }[];
  orders: {
    id: string;
    code: string;
    projectCode: string;
    projectName: string;
    mix: string;
    quantityM3: number;
    windowStart: string;
    windowEnd: string;
    deliverySite: string;
    pumpRequired: boolean;
    status: string;
    fulfilment: Fulfilment;
  }[];
}

export const ORDER_STATUSES = [
  "DRAFT",
  "REQUESTED",
  "CONFIRMED",
  "IN_PROGRESS",
  "DELIVERED",
  "CANCELLED",
] as const;
