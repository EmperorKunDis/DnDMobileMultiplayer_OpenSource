import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { requireAuth, requireGM } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createCampaignSchema, updateCampaignSchema, createNPCSchema, updateNPCSchema, createMapSchema, createEncounterSchema, createNoteSchema } from "../utils/validation.js";

const router = Router();
const prisma = new PrismaClient();

// ============================================
// CAMPAIGN CRUD
// ============================================

// GET /api/campaigns
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const campaigns = await prisma.campaign.findMany({
      where: {
        OR: [
          { gmId: req.user!.userId },
          { sessions: { some: { players: { some: { userId: req.user!.userId } } } } },
        ],
      },
      orderBy: { updatedAt: "desc" },
    });
    res.json({ success: true, data: campaigns });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// POST /api/campaigns
router.post("/", requireAuth, validate(createCampaignSchema), async (req: Request, res: Response) => {
  try {
    const campaign = await prisma.campaign.create({
      data: {
        gmId: req.user!.userId,
        ...req.body,
        settings: req.body.settings || {
          allowHomebrew: true, useEncumbrance: false, useFlanking: false,
          criticalHitRule: "double_dice", deathSaveRule: "standard",
          restVariant: "standard", startingLevel: 1, maxPlayers: 6,
        },
      },
    });
    // Update user role to GM if first campaign
    await prisma.user.update({ where: { id: req.user!.userId }, data: { role: "GM" } });
    res.status(201).json({ success: true, data: campaign });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// GET /api/campaigns/:id
router.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const campaign = await prisma.campaign.findUnique({
      where: { id: req.params.id },
      include: { npcs: true, maps: true, encounters: true, sessions: { orderBy: { createdAt: "desc" }, take: 10 } },
    });
    if (!campaign) { res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Campaign not found" } }); return; }
    res.json({ success: true, data: campaign });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// PATCH /api/campaigns/:id
router.patch("/:id", requireAuth, validate(updateCampaignSchema), async (req: Request, res: Response) => {
  try {
    const existing = await prisma.campaign.findFirst({ where: { id: req.params.id, gmId: req.user!.userId } });
    if (!existing) { res.status(403).json({ success: false, error: { code: "FORBIDDEN", message: "Not the GM of this campaign" } }); return; }
    const campaign = await prisma.campaign.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: campaign });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// DELETE /api/campaigns/:id
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const existing = await prisma.campaign.findFirst({ where: { id: req.params.id, gmId: req.user!.userId } });
    if (!existing) { res.status(403).json({ success: false, error: { code: "FORBIDDEN", message: "Not the GM" } }); return; }
    await prisma.campaign.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// ============================================
// NPCs
// ============================================

router.get("/:id/npcs", requireAuth, async (req: Request, res: Response) => {
  try {
    const npcs = await prisma.nPC.findMany({ where: { campaignId: req.params.id }, orderBy: { name: "asc" } });
    res.json({ success: true, data: npcs });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

router.post("/:id/npcs", requireAuth, validate(createNPCSchema), async (req: Request, res: Response) => {
  try {
    const npc = await prisma.nPC.create({ data: { campaignId: req.params.id, ...req.body } });
    res.status(201).json({ success: true, data: npc });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

router.patch("/:id/npcs/:npcId", requireAuth, validate(updateNPCSchema), async (req: Request, res: Response) => {
  try {
    const npc = await prisma.nPC.update({ where: { id: req.params.npcId }, data: req.body });
    res.json({ success: true, data: npc });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

router.delete("/:id/npcs/:npcId", requireAuth, async (req: Request, res: Response) => {
  try {
    await prisma.nPC.delete({ where: { id: req.params.npcId } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// ============================================
// MAPS
// ============================================

router.get("/:id/maps", requireAuth, async (req: Request, res: Response) => {
  try {
    const maps = await prisma.gameMap.findMany({ where: { campaignId: req.params.id } });
    res.json({ success: true, data: maps });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

router.post("/:id/maps", requireAuth, validate(createMapSchema), async (req: Request, res: Response) => {
  try {
    const map = await prisma.gameMap.create({ data: { campaignId: req.params.id, ...req.body } });
    res.status(201).json({ success: true, data: map });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

router.patch("/:id/maps/:mapId", requireAuth, async (req: Request, res: Response) => {
  try {
    const map = await prisma.gameMap.update({ where: { id: req.params.mapId }, data: req.body });
    res.json({ success: true, data: map });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

router.delete("/:id/maps/:mapId", requireAuth, async (req: Request, res: Response) => {
  try {
    await prisma.gameMap.delete({ where: { id: req.params.mapId } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// ============================================
// ENCOUNTERS
// ============================================

router.get("/:id/encounters", requireAuth, async (req: Request, res: Response) => {
  try {
    const encounters = await prisma.encounter.findMany({ where: { campaignId: req.params.id } });
    res.json({ success: true, data: encounters });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

router.post("/:id/encounters", requireAuth, validate(createEncounterSchema), async (req: Request, res: Response) => {
  try {
    const encounter = await prisma.encounter.create({ data: { campaignId: req.params.id, ...req.body } });
    res.status(201).json({ success: true, data: encounter });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

router.delete("/:id/encounters/:encId", requireAuth, async (req: Request, res: Response) => {
  try {
    await prisma.encounter.delete({ where: { id: req.params.encId } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// ============================================
// NOTES
// ============================================

router.get("/:id/notes", requireAuth, async (req: Request, res: Response) => {
  try {
    const isGM = !!(await prisma.campaign.findFirst({ where: { id: req.params.id, gmId: req.user!.userId } }));
    const notes = await prisma.campaignNote.findMany({
      where: { campaignId: req.params.id, ...(isGM ? {} : { isSecret: false }) },
      orderBy: { updatedAt: "desc" },
    });
    res.json({ success: true, data: notes });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

router.post("/:id/notes", requireAuth, validate(createNoteSchema), async (req: Request, res: Response) => {
  try {
    const note = await prisma.campaignNote.create({ data: { campaignId: req.params.id, ...req.body } });
    res.status(201).json({ success: true, data: note });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

router.delete("/:id/notes/:noteId", requireAuth, async (req: Request, res: Response) => {
  try {
    await prisma.campaignNote.delete({ where: { id: req.params.noteId } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

export default router;
