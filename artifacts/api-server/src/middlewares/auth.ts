import { type Request, type Response, type NextFunction } from "express";
import crypto from "crypto";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || (
  process.env.NODE_ENV === "development"
    ? (() => {
        const generated = crypto.randomBytes(32).toString("hex");
        console.warn("WARNING: JWT_SECRET not set — using auto-generated secret (dev only, tokens will not persist across restarts)");
        return generated;
      })()
    : (() => { throw new Error("JWT_SECRET environment variable is required in production"); })()
);

export interface AuthRequest extends Request {
  userId?: number;
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "No token provided" });
    return;
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number };
    req.userId = decoded.userId;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

export function signToken(userId: number): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "30d" });
}
