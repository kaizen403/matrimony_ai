import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import { prisma } from "./lib/prisma.js";
import { config } from "./config/index.js";
import { initClustering } from "./services/clustering.js";
import usersRouter from "./routes/users.js";
import matchRouter from "./routes/match.js";
import analyticsRouter, { clustersRouter } from "./routes/analytics.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", async (_req: Request, res: Response) => {
  const userCount = await prisma.user.count();
  const embeddingCount = await prisma.userEmbedding.count();
  
  res.json({
    status: "ok",
    users: userCount,
    embeddings: embeddingCount,
    database: "postgresql+pgvector",
    embedding_model: "gemini-text-embedding-004",
  });
});

// Routes
app.use("/users", usersRouter);
app.use("/match", matchRouter);
app.use("/analytics", analyticsRouter);
app.use("/clusters", clustersRouter);

// Error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Error:", err);
  res.status(500).json({ error: err.message || "Internal server error" });
});

// Start server
async function main() {
  console.log("[Startup] Starting MatriAI API server...");
  console.log(`[Config] Port: ${config.server.port}`);
  
  // Enable pgvector extension
  try {
    await prisma.$executeRaw`CREATE EXTENSION IF NOT EXISTS vector`;
    console.log("[DB] pgvector extension enabled");
  } catch (e) {
    console.log("[DB] pgvector extension already exists or cannot be created");
  }
  
  // Initialize clustering
  await initClustering();
  
  app.listen(config.server.port, () => {
    console.log(`[Server] MatriAI API running on http://localhost:${config.server.port}`);
    console.log("[Info] Endpoints:");
    console.log("  GET  /health");
    console.log("  GET  /users");
    console.log("  POST /users");
    console.log("  GET  /users/:id");
    console.log("  PUT  /users/:id");
    console.log("  DELETE /users/:id");
    console.log("  GET  /match");
    console.log("  GET  /match/personalized");
    console.log("  GET  /match/advanced");
    console.log("  POST /analytics/track");
    console.log("  GET  /analytics/user/:id");
    console.log("  POST /clusters/rebuild");
    console.log("  GET  /clusters/status");
  });
}

main().catch(console.error);
