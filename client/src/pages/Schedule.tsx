import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../api";
import type { ScheduleResponse } from "../types";

const DAY_START = 6; // 06:00
const DAY_END = 19; // 19:00
const SPAN = DAY_END - DAY_START;

const PALETTE = [
  "bg-sky-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-violet-500",
  "bg-rose-500",
  "bg-teal-500",
];

function colorFor(code: string): string {
  let h = 0;
  for (const c of code) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

// Fractional UTC hour, so seeded UTC times render consistently anywhere.
function utcHour(iso: string): number {
  const d = new Date(iso);
  return d.getUTCHours() + d.getUTCMinutes() / 60;
}
function hhmm(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(
    d.getUTCMinutes(),
  ).padStart(2, "0")}`;
}
function clampPct(h: number): number {
  return Math.min(100, Math.max(0, ((h - DAY_START) / SPAN) * 100));
}
function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
function shiftDay(date: string, delta: number): string {
  const d = new Date(`${date}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export default function Schedule() {
  const [date, setDate] = useState(todayISO());
  const [data, setData] = useState<ScheduleResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api<ScheduleResponse>(`/schedule?date=${date}`));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to load schedule");
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    void load();
  }, [load]);

  const hours = Array.from({ length: SPAN + 1 }, (_, i) => DAY_START + i);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Day schedule
          </h1>
          <p className="text-sm text-slate-500">
            Truck bookings &amp; concrete deliveries
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDate(shiftDay(date, -1))}
            className="rounded-md border border-slate-300 px-2 py-1.5 text-sm hover:bg-slate-100"
          >
            ←
          </button>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
          />
          <button
            onClick={() => setDate(shiftDay(date, 1))}
            className="rounded-md border border-slate-300 px-2 py-1.5 text-sm hover:bg-slate-100"
          >
            →
          </button>
          <button
            onClick={() => setDate(todayISO())}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
          >
            Today
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
          <div className="w-40 shrink-0 px-3 py-2 font-medium">Truck</div>
          <div className="relative flex-1">
            <div className="flex">
              {hours.map((h) => (
                <div
                  key={h}
                  className="flex-1 border-l border-slate-200 px-1 py-2"
                >
                  {String(h).padStart(2, "0")}:00
                </div>
              ))}
            </div>
          </div>
        </div>

        {loading && (
          <div className="px-4 py-6 text-sm text-slate-500">Loading…</div>
        )}

        {!loading &&
          data?.trucks.map((truck) => (
            <div
              key={truck.id}
              className="flex border-b border-slate-100 last:border-0"
            >
              <div className="w-40 shrink-0 px-3 py-3">
                <div className="text-sm font-medium text-slate-800">
                  {truck.code}
                </div>
                <div className="text-xs text-slate-500">
                  {truck.type} · {truck.capacityM3} m³
                </div>
              </div>
              <div className="relative my-2 mr-2 flex-1">
                <div
                  className="relative h-12 rounded bg-slate-50"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(to right, #e2e8f0 0 1px, transparent 1px " +
                      `calc(100% / ${SPAN}))`,
                  }}
                >
                  {truck.assignments.map((a) => {
                    const left = clampPct(utcHour(a.start));
                    const right = clampPct(utcHour(a.end));
                    return (
                      <div
                        key={a.id}
                        title={`${a.orderCode} · ${a.projectName} · ${a.mix} · ${a.loadM3} m³ (${hhmm(
                          a.start,
                        )}–${hhmm(a.end)})`}
                        className={`absolute top-1 flex h-10 items-center overflow-hidden rounded px-2 text-xs font-medium text-white ${colorFor(
                          a.projectCode,
                        )}`}
                        style={{
                          left: `${left}%`,
                          width: `${Math.max(right - left, 2)}%`,
                        }}
                      >
                        <span className="truncate">
                          {a.projectCode} · {a.loadM3}m³
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}

        {!loading && data && data.trucks.length === 0 && (
          <div className="px-4 py-6 text-sm text-slate-500">
            No active trucks. Add trucks in the Trucks tab.
          </div>
        )}
      </div>

      <h2 className="mb-2 mt-6 text-sm font-semibold text-slate-700">
        Orders pouring this day ({data?.orders.length ?? 0})
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data?.orders.map((o) => {
          const f = o.fulfilment;
          const badge = f.fullyCovered
            ? ["bg-emerald-100 text-emerald-700", "Fully covered"]
            : f.assignedM3 === 0
              ? ["bg-red-100 text-red-700", "No trucks assigned"]
              : [
                  "bg-amber-100 text-amber-700",
                  `Needs ${f.remainingM3} m³ more`,
                ];
          return (
            <div
              key={o.id}
              className="rounded-lg border border-slate-200 bg-white p-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-800">{o.code}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                  {o.status}
                </span>
              </div>
              <div className="mt-1 text-sm text-slate-600">
                {o.projectCode} — {o.projectName}
              </div>
              <div className="text-xs text-slate-500">
                {o.mix} · {o.quantityM3} m³ · {hhmm(o.windowStart)}–
                {hhmm(o.windowEnd)}
                {o.pumpRequired && " · pump"}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {o.deliverySite}
              </div>
              <span
                className={`mt-2 inline-block rounded px-2 py-0.5 text-xs font-medium ${badge[0]}`}
              >
                {badge[1]}
              </span>
            </div>
          );
        })}
        {data && data.orders.length === 0 && (
          <p className="text-sm text-slate-500">No orders for this day.</p>
        )}
      </div>
    </div>
  );
}
