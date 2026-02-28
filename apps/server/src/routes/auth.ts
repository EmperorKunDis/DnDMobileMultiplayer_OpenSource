import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import { requireAuth, signToken } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { registerSchema, loginSchema, updateProfileSchema } from "../utils/validation.js";

const router = Router();
const prisma = new PrismaClient();

// POST /api/auth/register
router.post("/register", validate(registerSchema), async (req: Request, res: Response) => {
  try {
    const { email, username, password } = req.body;

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });
    if (existing) {
      res.status(409).json({ success: false, error: { code: "CONFLICT", message: "Email or username already exists" } });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, username, passwordHash },
    });

    const token = signToken({ userId: user.id, username: user.username, role: user.role });

    res.status(201).json({
      success: true,
      data: {
        token,
        user: { id: user.id, email: user.email, username: user.username, avatarUrl: user.avatarUrl, role: user.role, createdAt: user.createdAt.toISOString() },
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// POST /api/auth/login
router.post("/login", validate(loginSchema), async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ success: false, error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ success: false, error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } });
      return;
    }

    const token = signToken({ userId: user.id, username: user.username, role: user.role });

    res.json({
      success: true,
      data: {
        token,
        user: { id: user.id, email: user.email, username: user.username, avatarUrl: user.avatarUrl, role: user.role, createdAt: user.createdAt.toISOString() },
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// GET /api/auth/me
router.get("/me", requireAuth, async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { id: true, email: true, username: true, avatarUrl: true, role: true, openrouterKey: true, createdAt: true },
    });
    if (!user) {
      res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "User not found" } });
      return;
    }

    res.json({
      success: true,
      data: {
        ...user,
        openrouterKey: user.openrouterKey ? "***configured***" : null,
        createdAt: user.createdAt.toISOString(),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// PATCH /api/auth/me
router.patch("/me", requireAuth, validate(updateProfileSchema), async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: req.body,
      select: { id: true, email: true, username: true, avatarUrl: true, role: true, createdAt: true },
    });

    res.json({ success: true, data: { ...user, createdAt: user.createdAt.toISOString() } });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

export default router;
