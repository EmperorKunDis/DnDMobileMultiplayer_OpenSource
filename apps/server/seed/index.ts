// ============================================================
// SRD Data Seed Script
// ============================================================
// Seeds the database with a demo GM user and sample campaign.
// SRD data (spells, monsters, equipment) is served from JSON
// files directly — no database seeding needed for those.
// ============================================================

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create demo GM user
  const passwordHash = await bcrypt.hash("dungeonmaster", 12);
  const gm = await prisma.user.upsert({
    where: { email: "gm@dnd-multiplayer.app" },
    update: {},
    create: {
      email: "gm@dnd-multiplayer.app",
      username: "DungeonMaster",
      passwordHash,
      role: "GM",
    },
  });
  console.log(`  GM user: ${gm.username} (${gm.email})`);

  // Create demo player
  const playerHash = await bcrypt.hash("adventurer", 12);
  const player = await prisma.user.upsert({
    where: { email: "player@dnd-multiplayer.app" },
    update: {},
    create: {
      email: "player@dnd-multiplayer.app",
      username: "Adventurer",
      passwordHash: playerHash,
      role: "PLAYER",
    },
  });
  console.log(`  Player user: ${player.username} (${player.email})`);

  // Create demo campaign
  const campaign = await prisma.campaign.upsert({
    where: { id: "demo-campaign" },
    update: {},
    create: {
      id: "demo-campaign",
      name: "The Lost Mines of Phandelver",
      description: "A classic introductory adventure for new players and DMs alike.",
      worldLore: "The Sword Coast is a dangerous land of monsters, bandits, and ancient ruins. The town of Phandalin sits at the edge of civilization, a frontier settlement recently reclaimed from the wilderness. Rumors speak of the legendary Forge of Spells, lost centuries ago in the mines beneath Wave Echo Cave.",
      gmId: gm.id,
      settings: {
        allowHomebrew: false,
        useEncumbrance: false,
        useFlanking: false,
        criticalHitRule: "double_dice",
        deathSaveRule: "standard",
        restVariant: "standard",
        startingLevel: 1,
        maxPlayers: 5,
      },
    },
  });
  console.log(`  Campaign: ${campaign.name}`);

  // Create demo NPCs
  await prisma.nPC.upsert({
    where: { id: "npc-barthen" },
    update: {},
    create: {
      id: "npc-barthen",
      campaignId: campaign.id,
      name: "Elmar Barthen",
      race: "Human",
      occupation: "General Store Owner",
      alignment: "Lawful Good",
      description: "A lean, balding middle-aged man with kind eyes and calloused hands from years of managing supplies.",
      personality: "Barthen is honest, hardworking, and genuinely concerned about the welfare of Phandalin. He speaks plainly and directly, without pretense. He values community and fairness above all.",
      motivation: "To see Phandalin thrive as a proper town. He worries about the Redbrands threatening local businesses.",
      secrets: "He knows that Gundren Rockseeker was heading to Wave Echo Cave but was kidnapped on the road. He's too afraid of the Redbrands to speak openly about it.",
      knownInfo: "Knows all the local merchants, the layout of Phandalin, recent trouble with the Redbrands gang, and that supplies have been delayed due to bandit activity on the Triboar Trail.",
      speechPattern: "Speaks plainly and directly. Uses simple words. Often sighs when talking about troubles. Calls everyone 'friend'.",
      attitude: "friendly",
    },
  });

  await prisma.nPC.upsert({
    where: { id: "npc-glasstaff" },
    update: {},
    create: {
      id: "npc-glasstaff",
      campaignId: campaign.id,
      name: "Glasstaff (Iarno Albrek)",
      race: "Human",
      occupation: "Leader of the Redbrands",
      alignment: "Lawful Evil",
      description: "A short, dark-bearded man wearing fine robes and carrying a glass staff that glows faintly green. His eyes are calculating and cold.",
      personality: "Arrogant, intelligent, and utterly self-serving. He presents a cultured, reasonable facade but is ruthless when his authority is challenged. He believes himself superior to the common folk of Phandalin.",
      motivation: "Power and wealth. He serves the Black Spider in exchange for magical knowledge and protection. He wants to control Phandalin as his personal fiefdom.",
      secrets: "He is actually Iarno Albrek, a member of the Lords' Alliance who was sent to Phandalin months ago and went missing. He betrayed the Alliance to serve the Black Spider. His glass staff is a Staff of Defense.",
      knownInfo: "Knows the location of Wave Echo Cave (from the Black Spider), the Redbrand hideout layout, and details about the Black Spider's plans to control the Forge of Spells.",
      speechPattern: "Speaks in an educated, condescending tone. Uses formal vocabulary. Often pauses dramatically. Refers to himself in the third person when angry.",
      attitude: "hostile",
      isHostile: true,
      statBlock: {
        name: "Evil Mage",
        size: "Medium",
        type: "humanoid",
        alignment: "lawful evil",
        armorClass: 12,
        armorType: "15 with mage armor",
        hitPoints: 22,
        hitDice: "5d8",
        speed: { walk: 30 },
        abilities: { strength: 9, dexterity: 14, constitution: 11, intelligence: 17, wisdom: 12, charisma: 11 },
        savingThrows: { intelligence: 5, wisdom: 3 },
        skills: { arcana: 5, history: 5 },
        senses: { passive_perception: 11 },
        languages: ["Common", "Elvish", "Draconic"],
        challengeRating: "1",
        experiencePoints: 200,
        traits: [{ name: "Spellcasting", description: "Glasstaff is a 4th-level spellcaster. His spellcasting ability is Intelligence (spell save DC 13, +5 to hit with spell attacks)." }],
        actions: [{ name: "Quarterstaff", description: "Melee Weapon Attack: +1 to hit, reach 5 ft., one target. Hit: 2 (1d6-1) bludgeoning damage.", attackBonus: 1, damage: "1d6-1", damageType: "bludgeoning" }],
        reactions: [],
        legendaryActions: [],
        damageResistances: [],
        damageImmunities: [],
        conditionImmunities: [],
      },
      maxHP: 22,
      currentHP: 22,
      armorClass: 12,
      challengeRating: "1",
    },
  });
  console.log("  NPCs: Elmar Barthen, Glasstaff");

  // Create demo character for the player
  await prisma.character.upsert({
    where: { id: "char-demo-fighter" },
    update: {},
    create: {
      id: "char-demo-fighter",
      userId: player.id,
      name: "Thorin Ironforge",
      race: "Mountain Dwarf",
      className: "Fighter",
      subclass: "Champion",
      level: 3,
      experiencePoints: 900,
      background: "Soldier",
      alignment: "Lawful Good",
      backstory: "Thorin served twenty years in the dwarven militia, defending the mountain halls from orcs and goblins. When his company was disbanded, he took to adventuring, seeking to use his martial skills for a worthy cause.",
      personalityTraits: "I face problems head-on. A simple, direct solution is the best path to success. I can stare down a hell hound without flinching.",
      ideals: "Greater Good. Our lot is to lay down our lives in defense of others.",
      bonds: "I fight for those who cannot fight for themselves.",
      flaws: "I'd rather eat my armor than admit when I'm wrong.",
      strength: 16,
      dexterity: 12,
      constitution: 16,
      intelligence: 10,
      wisdom: 13,
      charisma: 8,
      maxHitPoints: 34,
      currentHitPoints: 34,
      temporaryHitPoints: 0,
      armorClass: 18,
      initiative: 1,
      speed: 25,
      hitDice: "3d10",
      hitDiceUsed: 0,
      proficiencyBonus: 2,
      savingThrows: ["strength", "constitution"],
      skills: { athletics: "proficient", intimidation: "proficient", perception: "proficient", survival: "proficient" },
      languages: ["Common", "Dwarvish"],
      armorProficiencies: ["light", "medium", "heavy", "shields"],
      weaponProficiencies: ["simple", "martial"],
      toolProficiencies: ["Smith's Tools"],
      features: [
        { name: "Fighting Style: Defense", description: "+1 AC while wearing armor", source: "Fighter", usesMax: null, usesRemaining: null, rechargeOn: null },
        { name: "Second Wind", description: "Regain 1d10+3 HP as a bonus action", source: "Fighter", usesMax: 1, usesRemaining: 1, rechargeOn: "short_rest" },
        { name: "Action Surge", description: "Take one additional action on your turn", source: "Fighter", usesMax: 1, usesRemaining: 1, rechargeOn: "short_rest" },
        { name: "Improved Critical", description: "Weapon attacks score a critical hit on a roll of 19 or 20", source: "Champion", usesMax: null, usesRemaining: null, rechargeOn: null },
      ],
      conditions: [],
      goldPieces: 45,
      silverPieces: 30,
    },
  });
  console.log("  Character: Thorin Ironforge (Level 3 Dwarf Fighter)");

  console.log("\nSeed completed successfully!");
  console.log("\nDemo credentials:");
  console.log("  GM:     gm@dnd-multiplayer.app / dungeonmaster");
  console.log("  Player: player@dnd-multiplayer.app / adventurer");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
