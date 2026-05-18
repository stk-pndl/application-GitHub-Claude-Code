import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { roleAtLeast, type Role } from "./lib/enums.js";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-only-change-me-in-production";
const TOKEN_TTL = "12h";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(user: AuthUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: TOKEN_TTL });
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing authorization token" });
  }
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET) as AuthUser & {
      iat: number;
      exp: number;
    };
    req.user = {
      id: payload.id,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireRole(min: Role) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    if (!roleAtLeast(req.user.role, min)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    next();
  };
}
