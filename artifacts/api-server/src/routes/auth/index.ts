import { Router, type IRouter } from "express";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { authMiddleware, signToken, type AuthRequest } from "../../middlewares/auth";

const router: IRouter = Router();

router.post("/auth/register", async (req, res): Promise<void> => {
  const { email, username, password } = req.body;

  if (!email || !username || !password) {
    res.status(400).json({ error: "Email, username, and password are required" });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters" });
    return;
  }

  if (username.length < 3) {
    res.status(400).json({ error: "Username must be at least 3 characters" });
    return;
  }

  const existingUser = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existingUser.length > 0) {
    res.status(409).json({ error: "Email already registered" });
    return;
  }

  const existingUsername = await db.select().from(usersTable).where(eq(usersTable.username, username)).limit(1);
  if (existingUsername.length > 0) {
    res.status(409).json({ error: "Username already taken" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({ email, username, passwordHash }).returning();

  const token = signToken(user.id);

  res.status(201).json({
    token,
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      isPremium: user.isPremium,
      totalScans: user.totalScans,
      highestScore: user.highestScore,
      avgScore: user.avgScore,
      createdAt: user.createdAt.toISOString(),
    },
  });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  if (!user.passwordHash) {
    res.status(401).json({ error: "This account uses social login. Please sign in with Google or Apple." });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const token = signToken(user.id);

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      isPremium: user.isPremium,
      totalScans: user.totalScans,
      highestScore: user.highestScore,
      avgScore: user.avgScore,
      createdAt: user.createdAt.toISOString(),
    },
  });
});

function generateUsername(name?: string, email?: string): string {
  const base = name
    ? name.toLowerCase().replace(/[^a-z0-9]/g, "")
    : email
      ? email.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "")
      : "user";
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base.slice(0, 12)}_${suffix}`;
}

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";

async function verifyGoogleToken(idToken: string): Promise<{ email: string; name?: string } | null> {
  try {
    const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    if (!res.ok) return null;
    const payload = await res.json() as {
      email?: string;
      name?: string;
      email_verified?: string;
      aud?: string;
    };
    if (!payload.email) return null;
    if (payload.email_verified === "false") return null;
    if (GOOGLE_CLIENT_ID && payload.aud !== GOOGLE_CLIENT_ID) return null;
    return { email: payload.email, name: payload.name };
  } catch {
    return null;
  }
}

async function verifyAppleToken(idToken: string): Promise<{ email: string; name?: string } | null> {
  try {
    const parts = idToken.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString()) as {
      email?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      email_verified?: string | boolean;
    };
    if (payload.iss !== "https://appleid.apple.com") return null;
    if (!payload.email) return null;
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    if (payload.email_verified === false || payload.email_verified === "false") return null;
    return { email: payload.email };
  } catch {
    return null;
  }
}

function userResponse(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    isPremium: user.isPremium,
    totalScans: user.totalScans,
    highestScore: user.highestScore,
    avgScore: user.avgScore,
    createdAt: user.createdAt.toISOString(),
  };
}

router.post("/auth/social", async (req, res): Promise<void> => {
  const { provider, idToken, fullName } = req.body;

  if (!provider || !idToken) {
    res.status(400).json({ error: "Provider and idToken are required" });
    return;
  }

  if (provider !== "google" && provider !== "apple") {
    res.status(400).json({ error: "Invalid provider. Must be 'google' or 'apple'" });
    return;
  }

  let verified: { email: string; name?: string } | null = null;

  if (provider === "google") {
    verified = await verifyGoogleToken(idToken);
  } else {
    verified = await verifyAppleToken(idToken);
    if (verified && fullName) {
      verified.name = fullName;
    }
  }

  if (!verified) {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }

  const [existingUser] = await db.select().from(usersTable).where(eq(usersTable.email, verified.email)).limit(1);

  if (existingUser) {
    const token = signToken(existingUser.id);
    res.json({ token, user: userResponse(existingUser) });
    return;
  }

  let username = generateUsername(verified.name, verified.email);
  const [existingUsername] = await db.select().from(usersTable).where(eq(usersTable.username, username)).limit(1);
  if (existingUsername) {
    username = generateUsername(verified.name, verified.email);
  }

  const [newUser] = await db.insert(usersTable).values({
    email: verified.email,
    username,
    authProvider: provider,
  }).returning();

  const token = signToken(newUser.id);
  res.json({ token, user: userResponse(newUser) });
});

router.delete("/auth/me", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  const userId = req.userId!;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  await db.delete(usersTable).where(eq(usersTable.id, userId));
  res.json({ success: true });
});

router.post("/auth/subscribe", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  await db.update(usersTable).set({ isPremium: true }).where(eq(usersTable.id, req.userId!));

  res.json({
    id: user.id,
    email: user.email,
    username: user.username,
    isPremium: true,
    totalScans: user.totalScans,
    highestScore: user.highestScore,
    avgScore: user.avgScore,
    createdAt: user.createdAt.toISOString(),
  });
});

router.get("/auth/me", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    id: user.id,
    email: user.email,
    username: user.username,
    isPremium: user.isPremium,
    totalScans: user.totalScans,
    highestScore: user.highestScore,
    avgScore: user.avgScore,
    createdAt: user.createdAt.toISOString(),
  });
});

export default router;
