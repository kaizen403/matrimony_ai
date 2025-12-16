import { z } from "zod";

// Load environment variables
const envSchema = z.object({
  DATABASE_URL: z.string(),
  GEMINI_API_KEY: z.string(),
  PORT: z.coerce.number().default(8000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

export const env = envSchema.parse(process.env);

export const config = {
  database: {
    url: env.DATABASE_URL,
  },
  gemini: {
    apiKey: env.GEMINI_API_KEY,
    embeddingModel: "text-embedding-004",
  },
  server: {
    port: env.PORT,
  },
  clustering: {
    minUsersForClustering: 10,
    maxClusters: 20,
    minClusters: 5,
    usersPerCluster: 50,
    rebuildIntervalHours: 24,
  },
  search: {
    defaultTopK: 10,
    maxTopK: 50,
    defaultAgeTolerance: 5,
  },
} as const;
