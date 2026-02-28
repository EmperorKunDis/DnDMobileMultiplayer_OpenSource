# D&D Mobile Multiplayer — Architecture Blueprint

> GameMaster on tablet/notebook. Players on phones with AR maps. AI-powered NPCs via OpenRouter.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Mobile App** | React Native 0.76+ / Expo SDK 52 / TypeScript |
| **AR** | ViroReact (marker-based AR rendering) |
| **Backend** | Node.js 22 / Express 5 / Socket.IO 4 |
| **Database** | PostgreSQL 16 (Prisma ORM) |
| **Cache/PubSub** | Redis 7 |
| **AI** | OpenRouter API (user-provided key) |
| **State** | Zustand (client) / Redis (server sessions) |
| **Monorepo** | Turborepo with npm workspaces |

## Project Structure

```
├── apps/
│   ├── mobile/          # React Native + Expo (player & GM)
│   └── server/          # Express + Socket.IO + Prisma
├── packages/
│   ├── shared-types/    # TypeScript interfaces (character, session, socket events, AI)
│   ├── dice-engine/     # Pure dice rolling logic (XdY, advantage, keep/drop, exploding)
│   └── srd-data/        # Parsed SRD 5e JSON data
├── data/srd-5e/         # BTMorton SRD JSON (spells, monsters, equipment)
├── assets/              # AR markers, tokens, sample maps
├── docker-compose.yml   # PostgreSQL + Redis + Server
└── turbo.json
```

## Database (Prisma Schema)

**File:** `apps/server/src/prisma/schema.prisma`

13 models covering the full game:

- **User** — auth, profile, encrypted OpenRouter API key
- **Campaign** — world lore, settings, homebrew rules
- **Session** — invite code, status (PREPARING→LOBBY→ACTIVE→COMBAT→PAUSED→ENDED), game state, turn order
- **SessionPlayer** — links user+character to session, tracks connection/AI status
- **Character** — complete D&D 5e character sheet (ability scores, HP, AC, spells, conditions, currency)
- **InventoryItem** — equipped/attuned items with SRD references
- **NPC** — personality, motivation, secrets, speech pattern, AI memory, relationship map, stat block
- **GameMap** — image, grid, fog of war, tokens, walls, lighting, AR marker binding
- **Encounter** — monsters, loot, difficulty, environment, triggers
- **CombatLogEntry** — per-action combat log (actor, target, dice, damage, AI flag)
- **ChatMessage** — typed messages (chat, narration, dice, NPC dialogue, whisper)
- **CampaignNote** — GM-only plot/NPC/location notes
- **AIInteractionLog** — every AI call logged (tokens, cost, latency)

## API Endpoints

### REST (`/api/...`)

| Group | Endpoints |
|-------|----------|
| Auth | `POST register/login/refresh/logout`, `GET/PATCH me` |
| Campaigns | Full CRUD + nested NPCs, maps, encounters, notes |
| Characters | Full CRUD + inventory, level-up, rest |
| Sessions | Create, join by invite code, QR generation, status changes |
| AI | NPC dialogue, combat AI, narration, encounter gen, item description, usage stats |
| SRD | Classes, races, spells, monsters, equipment, conditions (with filters) |
| Dice | `POST /api/dice/roll` — server-side verification |

### WebSocket (Socket.IO)

**File:** `packages/shared-types/src/socket-events.ts`

| Category | Client→Server | Server→Client |
|----------|--------------|---------------|
| Session | join, leave, reconnect | player_joined/left/disconnected, state_sync |
| Game | update_state, set_scene | state_updated, scene_set, notification |
| Map | switch, token_move/add/remove, fog_reveal/hide, ping | switched, token_moved, fog_updated, pinged |
| Combat | start, end, next_turn, action, request_ai_action | started, ended, turn_changed, action_resolved, hp_changed |
| Dice | roll | result (broadcast with rolls, critical/fumble) |
| Chat | message, typing | new_message, user_typing |
| AI | — | npc_speaking, npc_dialogue, narration, player_action, error |
| Character | update, use_spell_slot, take_damage, heal, conditions | updated |

## AI Integration (OpenRouter)

**Files:**
- `apps/server/src/ai/openrouter.client.ts` — API wrapper with fallback model, cost estimation
- `apps/server/src/ai/context-builder.ts` — builds optimized context windows from game state
- `apps/server/src/ai/templates/*.ts` — 7 prompt template modules

### Prompt Templates

| Template | Purpose | Temperature |
|----------|---------|-------------|
| **npc-dialogue** | In-character NPC conversation with personality, memory, skill checks | 0.85 |
| **npc-combat** | Tactical combat decisions based on INT, stat block, battlefield | 0.3 |
| **player-autopilot** | Conservative AI control of disconnected players | 0.3 |
| **narration** | Atmospheric scene descriptions (all 5 senses, second person plural) | 0.8 |
| **encounter-gen** | Balanced encounter design with SRD monsters, loot, twists | 0.75 |
| **item-description** | Evocative loot descriptions with identify hints and lore ties | 0.7 |
| **session-summary** | End-of-session recap, NPC memory updates, cliffhangers | 0.5 |

### Cost Optimization
- Rolling window of last 20 messages for context
- Cheap model (llama-3.1-8b) for routine tasks (item descriptions)
- Primary model (claude-sonnet) for NPC dialogue and narration
- Auto-summarization of old chat history
- Per-session and monthly token budgets

## AR System

- **Marker-based**: Printable A4 sheet with ArUco pattern placed on table
- **ViroReact** renders the map as a flat plane anchored to the detected marker
- Tokens are 2D sprites on the map plane
- Fog of war is a semi-transparent overlay
- HUD overlay (React Native) shows HP bar, dice buttons, initiative
- **Fallback**: 2D map view (react-native-svg) for devices without AR support

## Game Flow

```
GM: Create Session → [PREPARING] → Open Lobby → [LOBBY] → QR code generated
Players: Scan QR → Select Character → Join → GM sees player list
GM: Start Game → [ACTIVE] → exploration, NPC dialogue (AI), map viewing
GM: Start Combat → [COMBAT] → initiative, turn order, NPC actions (AI)
Combat ends → [ACTIVE] → loot, continue story
GM: End Session → [ENDED] → AI summary, XP, NPC memories updated
```

### Disconnection Handling
- 30s Socket.IO timeout → mark as disconnected
- AI autopilot activates (conservative mode)
- On reconnect: full state sync, AI released, action log shown

## Dice Engine

**File:** `packages/dice-engine/src/index.ts`

Supports: `XdY`, `XdY+M`, `4d6kh3` (keep highest), `dl/dh` (drop), `!` (exploding), `r1` (reroll), `ro1` (recursive reroll), advantage/disadvantage. Utility functions for ability scores, initiative, death saves, hit dice.

## Getting Started

```bash
# 1. Start infrastructure
docker-compose up -d

# 2. Install dependencies
npm install

# 3. Generate Prisma client
cd apps/server && npx prisma generate

# 4. Run migrations
npx prisma migrate dev

# 5. Seed SRD data
npm run db:seed

# 6. Start development
npm run dev:server    # Backend on :3001
npm run dev:mobile    # Expo mobile app
```
