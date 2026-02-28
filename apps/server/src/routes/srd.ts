import { Router, Request, Response } from "express";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

const router = Router();

// Load SRD data from JSON files
const SRD_DATA_DIR = join(process.cwd(), "../../data/srd-5e");

function loadSRDData(filename: string): any[] {
  const filepath = join(SRD_DATA_DIR, filename);
  if (!existsSync(filepath)) return [];
  try {
    return JSON.parse(readFileSync(filepath, "utf-8"));
  } catch {
    return [];
  }
}

// Lazy-load SRD data
let spells: any[] | null = null;
let monsters: any[] | null = null;
let equipment: any[] | null = null;

function getSpells() { if (!spells) spells = loadSRDData("spells.json"); return spells; }
function getMonsters() { if (!monsters) monsters = loadSRDData("monsters.json"); return monsters; }
function getEquipment() { if (!equipment) equipment = loadSRDData("equipment.json"); return equipment; }

// GET /api/srd/spells
router.get("/spells", (req: Request, res: Response) => {
  let data = getSpells();
  const { class: cls, level, school } = req.query;
  if (cls) data = data.filter((s: any) => s.classes?.some((c: string) => c.toLowerCase() === (cls as string).toLowerCase()));
  if (level !== undefined) data = data.filter((s: any) => s.level === parseInt(level as string, 10));
  if (school) data = data.filter((s: any) => s.school?.toLowerCase() === (school as string).toLowerCase());
  res.json({ success: true, data });
});

// GET /api/srd/spells/:name
router.get("/spells/:name", (req: Request, res: Response) => {
  const spell = getSpells().find((s: any) => s.name.toLowerCase().replace(/\s+/g, "-") === req.params.name.toLowerCase().replace(/\s+/g, "-"));
  if (!spell) { res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Spell not found" } }); return; }
  res.json({ success: true, data: spell });
});

// GET /api/srd/monsters
router.get("/monsters", (req: Request, res: Response) => {
  let data = getMonsters();
  const { cr, type, environment } = req.query;
  if (cr) data = data.filter((m: any) => m.challenge_rating === cr);
  if (type) data = data.filter((m: any) => m.type?.toLowerCase() === (type as string).toLowerCase());
  if (environment) data = data.filter((m: any) => m.environments?.some((e: string) => e.toLowerCase() === (environment as string).toLowerCase()));
  res.json({ success: true, data });
});

// GET /api/srd/monsters/:name
router.get("/monsters/:name", (req: Request, res: Response) => {
  const monster = getMonsters().find((m: any) => m.name.toLowerCase().replace(/\s+/g, "-") === req.params.name.toLowerCase().replace(/\s+/g, "-"));
  if (!monster) { res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Monster not found" } }); return; }
  res.json({ success: true, data: monster });
});

// GET /api/srd/equipment
router.get("/equipment", (req: Request, res: Response) => {
  let data = getEquipment();
  const { type, category } = req.query;
  if (type) data = data.filter((e: any) => e.equipment_category?.toLowerCase() === (type as string).toLowerCase());
  if (category) data = data.filter((e: any) => e.category?.toLowerCase() === (category as string).toLowerCase());
  res.json({ success: true, data });
});

// GET /api/srd/conditions
router.get("/conditions", (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: [
      { name: "Blinded", description: "A blinded creature can't see and automatically fails any ability check that requires sight. Attack rolls against the creature have advantage, and the creature's attack rolls have disadvantage." },
      { name: "Charmed", description: "A charmed creature can't attack the charmer or target the charmer with harmful abilities or magical effects. The charmer has advantage on any ability check to interact socially with the creature." },
      { name: "Deafened", description: "A deafened creature can't hear and automatically fails any ability check that requires hearing." },
      { name: "Frightened", description: "A frightened creature has disadvantage on ability checks and attack rolls while the source of its fear is within line of sight. The creature can't willingly move closer to the source of its fear." },
      { name: "Grappled", description: "A grappled creature's speed becomes 0, and it can't benefit from any bonus to its speed. The condition ends if the grappler is incapacitated or if an effect removes the grappled creature from the reach of the grappler." },
      { name: "Incapacitated", description: "An incapacitated creature can't take actions or reactions." },
      { name: "Invisible", description: "An invisible creature is impossible to see without the aid of magic or a special sense. The creature's location can be detected by any noise it makes or any tracks it leaves. Attack rolls against the creature have disadvantage, and the creature's attack rolls have advantage." },
      { name: "Paralyzed", description: "A paralyzed creature is incapacitated and can't move or speak. The creature automatically fails Strength and Dexterity saving throws. Attack rolls against the creature have advantage. Any attack that hits the creature is a critical hit if the attacker is within 5 feet." },
      { name: "Petrified", description: "A petrified creature is transformed, along with any nonmagical object it is wearing or carrying, into a solid inanimate substance. Its weight increases by a factor of ten, and it ceases aging." },
      { name: "Poisoned", description: "A poisoned creature has disadvantage on attack rolls and ability checks." },
      { name: "Prone", description: "A prone creature's only movement option is to crawl. The creature has disadvantage on attack rolls. An attack roll against the creature has advantage if the attacker is within 5 feet, otherwise disadvantage." },
      { name: "Restrained", description: "A restrained creature's speed becomes 0. Attack rolls against the creature have advantage, and the creature's attack rolls have disadvantage. The creature has disadvantage on Dexterity saving throws." },
      { name: "Stunned", description: "A stunned creature is incapacitated, can't move, and can speak only falteringly. The creature automatically fails Strength and Dexterity saving throws. Attack rolls against the creature have advantage." },
      { name: "Unconscious", description: "An unconscious creature is incapacitated, can't move or speak, and is unaware of its surroundings. The creature drops whatever it's holding and falls prone. Attack rolls against the creature have advantage. Any attack that hits is a critical hit if within 5 feet." },
    ],
  });
});

export default router;
