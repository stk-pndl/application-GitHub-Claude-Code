import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../api";
import { useAuth } from "../auth";
import type { Mix } from "../types";

export default function Mixes() {
  const { atLeast } = useAuth();
  const canEdit = atLeast("ADMIN");
  const [rows, setRows] = useState<Mix[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [strengthClass, setStrengthClass] = useState("");
  const [slump, setSlump] = useState("");

  const load = useCallback(async () => {
    try {
      setRows(await api<Mix[]>("/mixes"));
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
      await api("/mixes", {
        method: "POST",
        body: JSON.stringify({
          code,
          name,
          strengthClass,
          slump: slump || null,
        }),
      });
      setCode("");
      setName("");
      setStrengthClass("");
      setSlump("");
      load();
    } catch (e2) {
      setError(e2 instanceof ApiError ? e2.message : "Failed to create");
    }
  }

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">
        Concrete mixes
      </h1>
      <p className="mb-4 text-sm text-slate-500">
        Master data for what can be ordered.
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
            placeholder="Code (MIX-...)"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <input
            className="input"
            placeholder="Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className="input"
            placeholder="Strength (C25/30)"
            required
            value={strengthClass}
            onChange={(e) => setStrengthClass(e.target.value)}
          />
          <input
            className="input"
            placeholder="Slump (S3)"
            value={slump}
            onChange={(e) => setSlump(e.target.value)}
          />
          <button className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
            Add mix
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="px-4 py-2">Code</th>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Strength</th>
              <th className="px-4 py-2">Slump</th>
              <th className="px-4 py-2">Active</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} className="border-t border-slate-100">
                <td className="px-4 py-2 font-medium">{m.code}</td>
                <td className="px-4 py-2">{m.name}</td>
                <td className="px-4 py-2">{m.strengthClass}</td>
                <td className="px-4 py-2 text-slate-600">{m.slump ?? "—"}</td>
                <td className="px-4 py-2">{m.active ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
