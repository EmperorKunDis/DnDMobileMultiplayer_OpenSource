import { Router, Request, Response } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { diceRollSchema } from "../utils/validation.js";
import { roll } from "@dnd/dice-engine";

const router = Router();

// POST /api/dice/roll
router.post("/roll", requireAuth, validate(diceRollSchema), async (req: Request, res: Response) => {
  try {
    const { notation, advantage, disadvantage, label, type } = req.body;
    const result = roll(notation, { advantage, disadvantage, label, type });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(400).json({ success: false, error: { code: "INVALID_DICE", message: (err as Error).message } });
  }
});

export default router;
