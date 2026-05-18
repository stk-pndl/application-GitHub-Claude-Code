import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../api";
import { useAuth } from "../auth";
import type { Truck } from "../types";

const TYPES = ["MIXER", "PUMP", "TIPPER"];

export default function Trucks() {
  const { atLeast } = useAuth();
  const canEdit = atLeast("ADMIN");
  const [rows, setRows] = useState<Truck[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [capacityM3, setCapacityM3] = useState(8);
  const [type, setType] = useState("MIXER");

  const load = useCallback(async () => {
    try {
      setRows(await api<Truck[]>("/trucks"));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to load");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api("/trucks", {
        method: "POST",
        body: JSON.stringify({
          code,
          name: name || null,
          capacityM3: Number(capacityM3),
          type,
        }),
      });
      setCode("");
      setName("");
      setCapacityM3(8);
      setType("MIXER");
      load();
    } catch (e2) {
      setError(e2 instanceof ApiError ? e2.message : "Failed to create");
    }
  }

  async function toggleActive(t: Truck) {
    try {
      await api(`/trucks/${t.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active: !t.active }),
      });
      load();
    } catch {
      /* surfaced on reload */
    }
  }

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">Fleet</h1>
      <p className="mb-4 text-sm text-slate-500">
        Trucks &amp; pumps available for assignment.
      </p>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {canEdit && (
        <form
          onSubmit={create}
          className="mb-4 flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-white p-4"
        >
          <input
            className="input"
            placeholder="Code (MX-05)"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <input
            className="input"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className="input w-28"
            type="number"
            min={0.1}
            step={0.5}
            placeholder="Capacity"
            required
            value={capacityM3}
            onChange={(e) => setCapacityM3(Number(e.target.value))}
          />
          <select
            className="input"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <button className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
            Add truck
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="px-4 py-2">Code</th>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Type</th>
              <th className="px-4 py-2">Capacity m³</th>
              <th className="px-4 py-2">Active</th>
              {canEdit && <th className="px-4 py-2"></th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} className="border-t border-slate-100">
                <td className="px-4 py-2 font-medium">{t.code}</td>
                <td className="px-4 py-2">{t.name ?? "—"}</td>
                <td className="px-4 py-2">{t.type}</td>
                <td className="px-4 py-2">{t.capacityM3}</td>
                <td className="px-4 py-2">{t.active ? "Yes" : "No"}</td>
                {canEdit && (
                  <td className="px-4 py-2">
                    <button
                      onClick={() => toggleActive(t)}
                      className="text-xs text-slate-600 hover:underline"
                    >
                      {t.active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
