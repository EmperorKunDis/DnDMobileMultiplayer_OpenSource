import { Router, Request, Response } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { npcDialogueSchema, narrationSchema, encounterGenSchema, itemDescriptionSchema } from "../utils/validation.js";
import * as aiService from "../services/ai.service.js";

const router = Router();

// POST /api/ai/npc-dialogue
router.post("/npc-dialogue", requireAuth, validate(npcDialogueSchema), async (req: Request, res: Response) => {
  try {
    const result = await aiService.generateNPCDialogue({ userId: req.user!.userId, ...req.body });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "AI_ERROR", message: (err as Error).message } });
  }
});

// POST /api/ai/narration
router.post("/narration", requireAuth, validate(narrationSchema), async (req: Request, res: Response) => {
  try {
    const result = await aiService.generateNarration({ userId: req.user!.userId, ...req.body });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "AI_ERROR", message: (err as Error).message } });
  }
});

// POST /api/ai/encounter
router.post("/encounter", requireAuth, validate(encounterGenSchema), async (req: Request, res: Response) => {
  try {
    const result = await aiService.generateEncounter({ userId: req.user!.userId, ...req.body });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "AI_ERROR", message: (err as Error).message } });
  }
});

// POST /api/ai/item-description
router.post("/item-description", requireAuth, validate(itemDescriptionSchema), async (req: Request, res: Response) => {
  try {
    const result = await aiService.generateItemDescription({ userId: req.user!.userId, ...req.body });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "AI_ERROR", message: (err as Error).message } });
  }
});

// GET /api/ai/usage
router.get("/usage", requireAuth, async (req: Request, res: Response) => {
  try {
    const stats = await aiService.getUsageStats(req.user!.userId);
    res.json({ success: true, data: stats });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } });
  }
});

export default router;
