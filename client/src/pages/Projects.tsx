import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../api";
import { useAuth } from "../auth";
import type { Project } from "../types";

export default function Projects() {
  const { atLeast } = useAuth();
  const canEdit = atLeast("DISPATCHER");
  const [rows, setRows] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [client, setClient] = useState("");
  const [site, setSite] = useState("");

  const load = useCallback(async () => {
    try {
      setRows(await api<Project[]>("/projects"));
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
      await api("/projects", {
        method: "POST",
        body: JSON.stringify({
          code,
          name,
          client: client || null,
          site: site || null,
        }),
      });
      setCode("");
      setName("");
      setClient("");
      setSite("");
      load();
    } catch (e2) {
      setError(e2 instanceof ApiError ? e2.message : "Failed to create");
    }
  }

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">Projects</h1>
      <p className="mb-4 text-sm text-slate-500">
        Central entity — orders, and later invoices &amp; costs, attach here.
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
            placeholder="Code (PRJ-004)"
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
            placeholder="Client"
            value={client}
            onChange={(e) => setClient(e.target.value)}
          />
          <input
            className="input"
            placeholder="Site"
            value={site}
            onChange={(e) => setSite(e.target.value)}
          />
          <button className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
            Add project
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="px-4 py-2">Code</th>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Client</th>
              <th className="px-4 py-2">Site</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td className="px-4 py-2 font-medium">{p.code}</td>
                <td className="px-4 py-2">{p.name}</td>
                <td className="px-4 py-2 text-slate-600">{p.client ?? "—"}</td>
                <td className="px-4 py-2 text-slate-600">{p.site ?? "—"}</td>
                <td className="px-4 py-2">{p.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
