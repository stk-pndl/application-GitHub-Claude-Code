import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../api";
import { useAuth } from "../auth";
import {
  ORDER_STATUSES,
  type Mix,
  type Order,
  type Project,
  type Truck,
} from "../types";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
// datetime-local values are interpreted as UTC to stay consistent with the
// schedule view (the whole demo runs on UTC).
function toUtcIso(local: string): string {
  return `${local}:00.000Z`;
}
function toLocalInput(iso: string): string {
  return iso.slice(0, 16);
}
function hhmm(iso: string) {
  const d = new Date(iso);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(
    d.getUTCMinutes(),
  ).padStart(2, "0")}`;
}

export default function Orders() {
  const { atLeast } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [mixes, setMixes] = useState<Mix[]>([]);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [date, setDate] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [o, p, m, t] = await Promise.all([
        api<Order[]>(`/orders?date=${date}`),
        api<Project[]>("/projects"),
        api<Mix[]>("/mixes"),
        api<Truck[]>("/trucks"),
      ]);
      setOrders(o);
      setProjects(p);
      setMixes(m);
      setTrucks(t);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to load");
    }
  }, [date]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Concrete orders
          </h1>
          <p className="text-sm text-slate-500">
            Book concrete against a project and assign trucks
          </p>
        </div>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
        />
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {atLeast("REQUESTER") && (
        <NewOrderForm
          projects={projects}
          mixes={mixes}
          defaultDate={date}
          onCreated={load}
        />
      )}

      <div className="mt-4 space-y-3">
        {orders.map((o) => (
          <OrderCard
            key={o.id}
            order={o}
            trucks={trucks}
            onChange={load}
            canAssign={atLeast("DISPATCHER")}
            canEdit={atLeast("REQUESTER")}
          />
        ))}
        {orders.length === 0 && (
          <p className="text-sm text-slate-500">No orders for {date}.</p>
        )}
      </div>
    </div>
  );
}

function NewOrderForm({
  projects,
  mixes,
  defaultDate,
  onCreated,
}: {
  projects: Project[];
  mixes: Mix[];
  defaultDate: string;
  onCreated: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [mixId, setMixId] = useState("");
  const [quantityM3, setQuantityM3] = useState(8);
  const [windowStart, setWindowStart] = useState(`${defaultDate}T08:00`);
  const [windowEnd, setWindowEnd] = useState(`${defaultDate}T11:00`);
  const [deliverySite, setDeliverySite] = useState("");
  const [pumpRequired, setPumpRequired] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await api<Order>("/orders", {
        method: "POST",
        body: JSON.stringify({
          projectId,
          mixId,
          quantityM3: Number(quantityM3),
          windowStart: toUtcIso(windowStart),
          windowEnd: toUtcIso(windowEnd),
          deliverySite,
          pumpRequired,
        }),
      });
      setOpen(false);
      setDeliverySite("");
      onCreated();
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : "Failed to create order");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
      >
        + New order
      </button>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-xl border border-slate-200 bg-white p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Project">
          <select
            required
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="input"
          >
            <option value="">Select…</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Concrete mix">
          <select
            required
            value={mixId}
            onChange={(e) => setMixId(e.target.value)}
            className="input"
          >
            <option value="">Select…</option>
            {mixes.map((m) => (
              <option key={m.id} value={m.id}>
                {m.strengthClass} ({m.code})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Quantity (m³)">
          <input
            type="number"
            min={0.5}
            step={0.5}
            required
            value={quantityM3}
            onChange={(e) => setQuantityM3(Number(e.target.value))}
            className="input"
          />
        </Field>
        <Field label="Window start">
          <input
            type="datetime-local"
            required
            value={windowStart}
            onChange={(e) => setWindowStart(e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Window end">
          <input
            type="datetime-local"
            required
            value={windowEnd}
            onChange={(e) => setWindowEnd(e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Delivery site">
          <input
            type="text"
            required
            value={deliverySite}
            onChange={(e) => setDeliverySite(e.target.value)}
            className="input"
            placeholder="e.g. Pier 3 footing"
          />
        </Field>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm text-slate-600">
        <input
          type="checkbox"
          checked={pumpRequired}
          onChange={(e) => setPumpRequired(e.target.checked)}
        />
        Concrete pump required
      </label>

      {err && (
        <div className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {err}
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {busy ? "Creating…" : "Create order"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function OrderCard({
  order,
  trucks,
  onChange,
  canAssign,
  canEdit,
}: {
  order: Order;
  trucks: Truck[];
  onChange: () => void;
  canAssign: boolean;
  canEdit: boolean;
}) {
  const f = order.fulfilment;
  const badge = f.fullyCovered
    ? ["bg-emerald-100 text-emerald-700", "Fully covered"]
    : f.assignedM3 === 0
      ? ["bg-red-100 text-red-700", "No trucks"]
      : ["bg-amber-100 text-amber-700", `${f.remainingM3} m³ short`];

  async function setStatus(status: string) {
    try {
      await api(`/orders/${order.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      onChange();
    } catch {
      /* surfaced by reload */
    }
  }
  async function removeAssignment(id: string) {
    try {
      await api(`/orders/${order.id}/assignments/${id}`, { method: "DELETE" });
      onChange();
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-semibold text-slate-800">{order.code}</span>
          <span className="ml-2 text-sm text-slate-600">
            {order.project.code} — {order.project.name}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded px-2 py-0.5 text-xs font-medium ${badge[0]}`}
          >
            {badge[1]}
          </span>
          {canEdit ? (
            <select
              value={order.status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-md border border-slate-300 px-2 py-1 text-xs"
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          ) : (
            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              {order.status}
            </span>
          )}
        </div>
      </div>

      <div className="mt-1 text-sm text-slate-600">
        {order.mix.strengthClass} · {order.quantityM3} m³ ·{" "}
        {hhmm(order.windowStart)}–{hhmm(order.windowEnd)}
        {order.pumpRequired && " · pump"} · {order.deliverySite}
      </div>

      <div className="mt-3">
        <p className="mb-1 text-xs font-medium text-slate-500">
          Truck assignments ({f.assignedM3} / {f.quantityM3} m³)
        </p>
        {order.assignments.length === 0 && (
          <p className="text-xs text-slate-400">None yet.</p>
        )}
        <div className="flex flex-wrap gap-2">
          {order.assignments.map((a) => (
            <div
              key={a.id}
              className="flex items-center gap-2 rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700"
            >
              <span>
                {a.truck.code} · {a.loadM3} m³ · {hhmm(a.start)}–{hhmm(a.end)}
              </span>
              {canAssign && (
                <button
                  onClick={() => removeAssignment(a.id)}
                  className="text-red-600 hover:underline"
                >
                  remove
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {canAssign && order.status !== "CANCELLED" && (
        <AssignForm order={order} trucks={trucks} onAssigned={onChange} />
      )}

      {canEdit && order.status !== "CANCELLED" && (
        <button
          onClick={() => setStatus("CANCELLED")}
          className="mt-3 text-xs text-red-600 hover:underline"
        >
          Cancel order
        </button>
      )}
    </div>
  );
}

function AssignForm({
  order,
  trucks,
  onAssigned,
}: {
  order: Order;
  trucks: Truck[];
  onAssigned: () => void;
}) {
  const [truckId, setTruckId] = useState("");
  const [start, setStart] = useState(toLocalInput(order.windowStart));
  const [end, setEnd] = useState(toLocalInput(order.windowEnd));
  const [loadM3, setLoadM3] = useState(8);
  const [err, setErr] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<
    { orderCode: string; start: string; end: string }[]
  >([]);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setConflicts([]);
    try {
      await api(`/orders/${order.id}/assignments`, {
        method: "POST",
        body: JSON.stringify({
          truckId,
          start: toUtcIso(start),
          end: toUtcIso(end),
          loadM3: Number(loadM3),
        }),
      });
      onAssigned();
    } catch (e2) {
      if (e2 instanceof ApiError && e2.status === 409) {
        const body = e2.body as {
          conflicts?: { orderCode: string; start: string; end: string }[];
        };
        setConflicts(body.conflicts ?? []);
        setErr("Truck already booked in this window");
      } else {
        setErr(e2 instanceof ApiError ? e2.message : "Failed to assign");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="mt-3 rounded-lg border border-dashed border-slate-300 p-3"
    >
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs text-slate-500">
          Truck
          <select
            required
            value={truckId}
            onChange={(e) => setTruckId(e.target.value)}
            className="input mt-0.5 block"
          >
            <option value="">Select…</option>
            {trucks
              .filter((t) => t.active)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} ({t.type}, {t.capacityM3} m³)
                </option>
              ))}
          </select>
        </label>
        <label className="text-xs text-slate-500">
          Start
          <input
            type="datetime-local"
            required
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="input mt-0.5 block"
          />
        </label>
        <label className="text-xs text-slate-500">
          End
          <input
            type="datetime-local"
            required
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className="input mt-0.5 block"
          />
        </label>
        <label className="text-xs text-slate-500">
          Load (m³)
          <input
            type="number"
            min={0.5}
            step={0.5}
            required
            value={loadM3}
            onChange={(e) => setLoadM3(Number(e.target.value))}
            className="input mt-0.5 block w-24"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-60"
        >
          {busy ? "…" : "Assign truck"}
        </button>
      </div>

      {err && (
        <div className="mt-2 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
          {err}
          {conflicts.length > 0 && (
            <ul className="mt-1 list-disc pl-4">
              {conflicts.map((c, i) => (
                <li key={i}>
                  {c.orderCode}: {hhmm(c.start)}–{hhmm(c.end)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}
