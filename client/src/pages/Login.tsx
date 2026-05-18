import { useState } from "react";
import { useAuth } from "../auth";

const DEMO = [
  ["admin@demo.test", "ADMIN"],
  ["dispatch@demo.test", "DISPATCHER"],
  ["requester@demo.test", "REQUESTER"],
  ["viewer@demo.test", "VIEWER"],
];

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("dispatch@demo.test");
  const [password, setPassword] = useState("demo1234");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full items-center justify-center">
      <form
        onSubmit={submit}
        className="w-80 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h1 className="mb-1 text-xl font-semibold text-slate-900">
          Logistics ordering
        </h1>
        <p className="mb-5 text-sm text-slate-500">
          Concrete &amp; truck booking
        </p>

        <label className="mb-1 block text-sm font-medium text-slate-700">
          Email
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-3 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />

        <label className="mb-1 block text-sm font-medium text-slate-700">
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-4 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />

        {error && (
          <div className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-md bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>

        <div className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <p className="mb-1 font-medium">Demo accounts (password demo1234)</p>
          {DEMO.map(([e, r]) => (
            <button
              key={e}
              type="button"
              onClick={() => {
                setEmail(e);
                setPassword("demo1234");
              }}
              className="mr-1 mb-1 rounded bg-slate-100 px-2 py-1 hover:bg-slate-200"
            >
              {r}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}
