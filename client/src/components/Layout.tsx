import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../auth";

const linkBase =
  "px-3 py-2 rounded-md text-sm font-medium transition-colors";

function navClass({ isActive }: { isActive: boolean }) {
  return `${linkBase} ${
    isActive
      ? "bg-slate-900 text-white"
      : "text-slate-600 hover:bg-slate-200"
  }`;
}

export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout, atLeast } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
        <div className="flex items-center gap-6">
          <span className="text-lg font-semibold text-slate-900">
            Logistics
          </span>
          <nav className="flex gap-1">
            <NavLink to="/" end className={navClass}>
              Schedule
            </NavLink>
            <NavLink to="/orders" className={navClass}>
              Orders
            </NavLink>
            <NavLink to="/projects" className={navClass}>
              Projects
            </NavLink>
            {atLeast("ADMIN") && (
              <>
                <NavLink to="/mixes" className={navClass}>
                  Mixes
                </NavLink>
                <NavLink to="/trucks" className={navClass}>
                  Trucks
                </NavLink>
              </>
            )}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-slate-600">
            {user?.name}{" "}
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">
              {user?.role}
            </span>
          </span>
          <button
            onClick={logout}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-100"
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="flex-1 overflow-auto p-6">{children}</main>
    </div>
  );
}
