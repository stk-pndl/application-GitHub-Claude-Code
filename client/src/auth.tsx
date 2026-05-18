import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api, setToken } from "./api";

export interface User {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "DISPATCHER" | "REQUESTER" | "VIEWER";
}

const RANK: Record<User["role"], number> = {
  VIEWER: 0,
  REQUESTER: 1,
  DISPATCHER: 2,
  ADMIN: 3,
};

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  atLeast: (role: User["role"]) => boolean;
}

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ user: User }>("/auth/me")
      .then((r) => setUser(r.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const r = await api<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setToken(r.token);
    setUser(r.user);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const atLeast = useCallback(
    (role: User["role"]) => (user ? RANK[user.role] >= RANK[role] : false),
    [user],
  );

  return (
    <Ctx.Provider value={{ user, loading, login, logout, atLeast }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
