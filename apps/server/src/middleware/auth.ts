// ============================================================
// JWT Authentication Middleware
// ============================================================

import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "change-me";

export interface AuthPayload {
  userId: string;
  username: string;
  role: "PLAYER" | "GM" | "ADMIN";
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

/**
 * Middleware that requires a valid JWT token.
 * Attaches `req.user` with userId, username, role.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ success: false, error: { code: "UNAUTHORIZED", message: "Missing or invalid Authorization header" } });
    return;
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as AuthPayload;
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ success: false, error: { code: "TOKEN_INVALID", message: "Invalid or expired token" } });
  }
}

/**
 * Middleware that requires the authenticated user to have GM or ADMIN role.
 * Must be used after `requireAuth`.
 */
export function requireGM(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ success: false, error: { code: "UNAUTHORIZED", message: "Not authenticated" } });
    return;
  }
  if (req.user.role !== "GM" && req.user.role !== "ADMIN") {
    res.status(403).json({ success: false, error: { code: "FORBIDDEN", message: "GameMaster or Admin role required" } });
    return;
  }
  next();
}

/**
 * Sign a JWT token for a user.
 */
export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
}

/**
 * Verify a JWT token and return the payload.
 */
export function verifyToken(token: string): AuthPayload {
  return jwt.verify(token, JWT_SECRET) as AuthPayload;
}
