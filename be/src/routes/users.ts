import { Router, Request, Response } from "express";
import type { Router as RouterType } from "express";
import { prisma } from "../lib/prisma.js";
import { upsertUserEmbedding, toFrontendFormat } from "../services/search.js";
import { buildUserText } from "../services/embeddings.js";
import { z } from "zod";

const router: RouterType = Router();

const userInputSchema = z.object({
  name: z.string().optional(),
  age: z.number().int().min(18).max(100),
  gender: z.string().min(1),
  maritalStatus: z.string().optional(),
  caste: z.string().optional(),
  sect: z.string().optional(),
  religion: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  education: z.string().optional(),
  occupation: z.string().optional(),
  income: z.string().optional(),
  about: z.string().optional(),
  partnerPreference: z.string().optional(),
  // New matrimony fields
  height: z.number().int().min(100).max(250).optional(), // cm
  weight: z.number().int().min(30).max(200).optional(), // kg
  complexion: z.string().optional(),
  bodyType: z.string().optional(),
  diet: z.string().optional(),
  smoking: z.string().optional(),
  drinking: z.string().optional(),
  motherTongue: z.string().optional(),
  familyType: z.string().optional(),
  familyStatus: z.string().optional(),
  manglik: z.string().optional(),
});

// Get all users (paginated)
router.get("/", async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = parseInt(req.query.offset as string) || 0;

    const [users, total] = await Promise.all([
      prisma.user.findMany({ take: limit, skip: offset, orderBy: { createdAt: "desc" } }),
      prisma.user.count(),
    ]);

    const formattedUsers = users.map(toFrontendFormat);
    res.json({ users: formattedUsers, total, limit, offset });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// Get user by ID
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(toFrontendFormat(user));
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

// Create new user
router.post("/", async (req: Request, res: Response) => {
  try {
    const parsed = userInputSchema.parse(req.body);

    const user = await prisma.user.create({ data: parsed });

    // Generate and store embedding
    const text = buildUserText(user);
    await upsertUserEmbedding(user.id, text);

    res.status(201).json({ user_id: user.id });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: "Failed to create user" });
  }
});

// Update user
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const parsed = userInputSchema.partial().parse(req.body);

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: parsed,
    });

    // Update embedding
    const text = buildUserText(user);
    await upsertUserEmbedding(user.id, text);

    res.json(toFrontendFormat(user));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: "Failed to update user" });
  }
});

// Delete user
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ status: "deleted", id: req.params.id });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete user" });
  }
});

export default router;
