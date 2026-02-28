import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import QRCode from "qrcode";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createSessionSchema, joinSessionSchema, updateSessionStatusSchema } from "../utils/validation.js";
import * as sessionService from "../services/session.service.js";

const router = Router();
const prisma = new PrismaClient();

// POST /api/sessions — create session (GM)
router.post("/", requireAuth, validate(createSessionSchema), async (req: Request, res: Response) => {
  try {
    const session = await sessionService.createSession(req.body.campaignId, req.body.name, req.user!.userId);
    res.status(201).json({ success: true, data: session });
  } catch (err) {
    res.status(400).json({ success: false, error: { code: "CREATE_FAILED", message: (err as Error).message } });
  }
});

// GET /api/sessions/:id — get session state
router.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const state = await sessionService.getSessionState(req.params.id);
    res.json({ success: true, data: state });
  } catch (err) {
    res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: (err as Error).message } });
  }
});

// GET /api/sessions/join/:inviteCode — get session info by invite
router.get("/join/:inviteCode", async (req: Request, res: Response) => {
  try {
    const session = await prisma.session.findUnique({
      where: { inviteCode: req.params.inviteCode },
      include: {
        campaign: { select: { name: true, imageUrl: true } },
        players: { select: { id: true } },
      },
    });
    if (!session) {
      res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Invalid invite code" } });
      return;
    }
    res.json({
      success: true,
      data: {
        sessionId: session.id,
        sessionName: session.name,
        campaignName: session.campaign.name,
        campaignImage: session.campaign.imageUrl,
        status: session.status,
        playerCount: session.players.length,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// POST /api/sessions/join/:inviteCode — join session with character
router.post("/join/:inviteCode", requireAuth, validate(joinSessionSchema), async (req: Request, res: Response) => {
  try {
    const player = await sessionService.joinSession(req.params.inviteCode, req.user!.userId, req.body.characterId);
    res.json({ success: true, data: player });
  } catch (err) {
    res.status(400).json({ success: false, error: { code: "JOIN_FAILED", message: (err as Error).message } });
  }
});

// GET /api/sessions/:id/qr — generate QR code PNG
router.get("/:id/qr", requireAuth, async (req: Request, res: Response) => {
  try {
    const session = await prisma.session.findUnique({ where: { id: req.params.id } });
    if (!session) {
      res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Session not found" } });
      return;
    }

    const baseUrl = process.env.APP_URL || "https://dnd-multiplayer.app";
    const joinUrl = `${baseUrl}/join/${session.inviteCode}`;

    const qrBuffer = await QRCode.toBuffer(joinUrl, {
      type: "png",
      width: 400,
      margin: 2,
      color: { dark: "#1a1a2e", light: "#ffffff" },
    });

    res.set("Content-Type", "image/png");
    res.send(qrBuffer);
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "QR_FAILED", message: (err as Error).message } });
  }
});

// PATCH /api/sessions/:id/status — change session status
router.patch("/:id/status", requireAuth, validate(updateSessionStatusSchema), async (req: Request, res: Response) => {
  try {
    const session = await sessionService.updateSessionStatus(req.params.id, req.body.status);
    res.json({ success: true, data: session });
  } catch (err) {
    res.status(400).json({ success: false, error: { code: "STATUS_FAILED", message: (err as Error).message } });
  }
});

// GET /api/sessions/:id/combat-log
router.get("/:id/combat-log", requireAuth, async (req: Request, res: Response) => {
  try {
    const log = await prisma.combatLogEntry.findMany({
      where: { sessionId: req.params.id },
      orderBy: { createdAt: "asc" },
    });
    res.json({ success: true, data: log });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

export default router;
