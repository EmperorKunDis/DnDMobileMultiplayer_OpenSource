// ============================================================
// D&D Mobile Multiplayer — Game Server Entry Point
// ============================================================
// Express REST API + Socket.IO real-time game engine
// ============================================================

import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { createServer } from "http";

import { errorHandler } from "./middleware/error.js";
import { initializeSocketIO } from "./socket/index.js";

// Route imports
import authRoutes from "./routes/auth.js";
import campaignRoutes from "./routes/campaigns.js";
import characterRoutes from "./routes/characters.js";
import sessionRoutes from "./routes/sessions.js";
import aiRoutes from "./routes/ai.js";
import srdRoutes from "./routes/srd.js";
import diceRoutes from "./routes/dice.js";

const app = express();
const httpServer = createServer(app);
const PORT = parseInt(process.env.PORT || "3001", 10);

// ============================================
// MIDDLEWARE
// ============================================

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));
app.use(express.json({ limit: "10mb" }));

// ============================================
// ROUTES
// ============================================

app.use("/api/auth", authRoutes);
app.use("/api/campaigns", campaignRoutes);
app.use("/api/characters", characterRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/srd", srdRoutes);
app.use("/api/dice", diceRoutes);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString(), version: "0.1.0" });
});

// ============================================
// SOCKET.IO
// ============================================

const io = initializeSocketIO(httpServer);

// ============================================
// ERROR HANDLER (must be last)
// ============================================

app.use(errorHandler);

// ============================================
// START SERVER
// ============================================

httpServer.listen(PORT, () => {
  console.log(`
  ⚔️  D&D Mobile Multiplayer Server
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  REST API:    http://localhost:${PORT}/api
  Socket.IO:   http://localhost:${PORT}
  Health:      http://localhost:${PORT}/api/health
  Environment: ${process.env.NODE_ENV || "development"}
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  `);
});

export { app, io };
