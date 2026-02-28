import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createCharacterSchema, updateCharacterSchema, addInventoryItemSchema } from "../utils/validation.js";
import * as characterService from "../services/character.service.js";

const router = Router();
const prisma = new PrismaClient();

// GET /api/characters — list user's characters
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const characters = await prisma.character.findMany({
      where: { userId: req.user!.userId },
      orderBy: { updatedAt: "desc" },
    });
    res.json({ success: true, data: characters });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// POST /api/characters — create character
router.post("/", requireAuth, validate(createCharacterSchema), async (req: Request, res: Response) => {
  try {
    const character = await prisma.character.create({
      data: {
        userId: req.user!.userId,
        ...req.body,
        currentHitPoints: req.body.maxHitPoints || 10,
        hitDice: req.body.hitDice || `${req.body.level || 1}d8`,
        savingThrows: req.body.savingThrows || [],
        skills: req.body.skills || {},
        languages: req.body.languages || ["Common"],
        features: req.body.features || [],
        conditions: [],
      },
    });
    res.status(201).json({ success: true, data: character });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// GET /api/characters/:id — full character sheet
router.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const character = await prisma.character.findFirst({
      where: { id: req.params.id, userId: req.user!.userId },
      include: { inventory: true },
    });
    if (!character) {
      res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Character not found" } });
      return;
    }
    res.json({ success: true, data: character });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// PATCH /api/characters/:id — update character
router.patch("/:id", requireAuth, validate(updateCharacterSchema), async (req: Request, res: Response) => {
  try {
    const existing = await prisma.character.findFirst({ where: { id: req.params.id, userId: req.user!.userId } });
    if (!existing) {
      res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Character not found" } });
      return;
    }
    const character = await prisma.character.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: character });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// DELETE /api/characters/:id
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const existing = await prisma.character.findFirst({ where: { id: req.params.id, userId: req.user!.userId } });
    if (!existing) {
      res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Character not found" } });
      return;
    }
    await prisma.character.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// POST /api/characters/:id/level-up
router.post("/:id/level-up", requireAuth, async (req: Request, res: Response) => {
  try {
    const character = await characterService.levelUp(req.params.id, req.user!.userId);
    res.json({ success: true, data: character });
  } catch (err) {
    res.status(400).json({ success: false, error: { code: "LEVEL_UP_FAILED", message: (err as Error).message } });
  }
});

// POST /api/characters/:id/rest
router.post("/:id/rest", requireAuth, async (req: Request, res: Response) => {
  try {
    const restType = req.body.type || "long";
    const character = restType === "short"
      ? await characterService.shortRest(req.params.id, req.user!.userId)
      : await characterService.longRest(req.params.id, req.user!.userId);
    res.json({ success: true, data: character });
  } catch (err) {
    res.status(400).json({ success: false, error: { code: "REST_FAILED", message: (err as Error).message } });
  }
});

// === INVENTORY ===

// GET /api/characters/:id/inventory
router.get("/:id/inventory", requireAuth, async (req: Request, res: Response) => {
  try {
    const items = await prisma.inventoryItem.findMany({ where: { characterId: req.params.id } });
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// POST /api/characters/:id/inventory
router.post("/:id/inventory", requireAuth, validate(addInventoryItemSchema), async (req: Request, res: Response) => {
  try {
    const item = await prisma.inventoryItem.create({
      data: { characterId: req.params.id, ...req.body },
    });
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// PATCH /api/characters/:id/inventory/:itemId
router.patch("/:id/inventory/:itemId", requireAuth, async (req: Request, res: Response) => {
  try {
    const item = await prisma.inventoryItem.update({
      where: { id: req.params.itemId },
      data: req.body,
    });
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

// DELETE /api/characters/:id/inventory/:itemId
router.delete("/:id/inventory/:itemId", requireAuth, async (req: Request, res: Response) => {
  try {
    await prisma.inventoryItem.delete({ where: { id: req.params.itemId } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

export default router;
