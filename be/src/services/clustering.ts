import { prisma } from "../lib/prisma.js";
import { config } from "../config/index.js";
import { kmeans } from "ml-kmeans";

// Inline type for user data
interface UserData {
  id?: string;
  age?: number | null;
  gender?: string | null;
  maritalStatus?: string | null;
  caste?: string | null;
  sect?: string | null;
  religion?: string | null;
  state?: string | null;
}

interface ClusterRecord {
  userId: string;
  clusterId: number;
}

interface MetadataRecord {
  id: string;
  data: unknown;
}

// Common castes for one-hot encoding
const COMMON_CASTES = ["Brahmin", "Sheikh", "Vysya", "Reddy", "Nair", "Jat", "Rajput", "Maratha", "Yadav", "Agarwal", "Kayastha", "Gupta", "Patel", "Sharma"];
const COMMON_STATES = ["Tamil Nadu", "Maharashtra", "Karnataka", "Delhi", "Uttar Pradesh", "Gujarat", "West Bengal", "Andhra Pradesh", "Telangana", "Kerala", "Rajasthan", "Punjab"];
const COMMON_RELIGIONS = ["Hindu", "Muslim", "Christian", "Sikh", "Jain", "Buddhist"];

// In-memory cache
let clusterCache: Map<string, number> = new Map();
let lastBuildTime: Date | null = null;

/**
 * Extract numerical features from user for clustering
 */
export function extractFeatures(user: UserData): number[] {
  const features: number[] = [];

  features.push((user.age ?? 30) / 100);

  const gender = (user.gender ?? "").toLowerCase();
  features.push(gender === "male" ? 0 : gender === "female" ? 1 : 0.5);

  const marital = (user.maritalStatus ?? "").toLowerCase();
  if (marital.includes("never")) features.push(0);
  else if (marital.includes("divorce")) features.push(0.5);
  else if (marital.includes("widow")) features.push(0.75);
  else features.push(0.25);

  // One-hot for religions
  const religion = user.religion ?? "";
  for (const r of COMMON_RELIGIONS) {
    features.push(religion.toLowerCase().includes(r.toLowerCase()) ? 1 : 0);
  }

  // One-hot for castes
  const caste = user.caste ?? "";
  for (const c of COMMON_CASTES) {
    features.push(caste.includes(c) ? 1 : 0);
  }

  // One-hot for states
  const state = user.state ?? "";
  for (const s of COMMON_STATES) {
    features.push(state.includes(s) ? 1 : 0);
  }

  return features;
}

/**
 * Build KMeans clusters from all users
 */
export async function buildClusters(forceRebuild: boolean = false): Promise<void> {
  if (!forceRebuild && lastBuildTime) {
    const hoursSinceLastBuild = (Date.now() - lastBuildTime.getTime()) / (1000 * 60 * 60);
    if (hoursSinceLastBuild < config.clustering.rebuildIntervalHours) {
      console.log("[KMeans] Using cached clusters");
      return;
    }
  }

  // Check DB cache
  if (!forceRebuild) {
    const metadata = await prisma.clusterMetadata.findUnique({ where: { id: "last_build_time" } });
    if (metadata) {
      const lastBuild = new Date((metadata.data as { timestamp: string }).timestamp);
      const hoursSinceLastBuild = (Date.now() - lastBuild.getTime()) / (1000 * 60 * 60);
      if (hoursSinceLastBuild < config.clustering.rebuildIntervalHours) {
        await loadClustersFromDb();
        return;
      }
    }
  }

  console.log("[KMeans] Building new clusters...");

  const allUsers = await prisma.user.findMany();

  if (allUsers.length < config.clustering.minUsersForClustering) {
    console.log(`[KMeans] Not enough users for clustering (${allUsers.length})`);
    return;
  }

  const features: number[][] = [];
  const userIds: string[] = [];

  for (const user of allUsers) {
    features.push(extractFeatures(user));
    userIds.push(user.id);
  }

  const nClusters = Math.min(
    config.clustering.maxClusters,
    Math.max(config.clustering.minClusters, Math.floor(allUsers.length / config.clustering.usersPerCluster))
  );

  const result = kmeans(features, nClusters, {
    initialization: "kmeans++",
    maxIterations: 100,
  });

  clusterCache.clear();

  // Delete existing and insert new
  await prisma.userCluster.deleteMany();

  const clusterData = userIds.map((userId, idx) => ({
    userId,
    clusterId: result.clusters[idx],
    features: features[idx],
  }));

  // Batch insert
  for (let i = 0; i < clusterData.length; i += 100) {
    const batch = clusterData.slice(i, i + 100);
    await prisma.userCluster.createMany({ data: batch });
    batch.forEach(item => clusterCache.set(item.userId, item.clusterId));
  }

  // Store metadata
  await prisma.clusterMetadata.upsert({
    where: { id: "last_build_time" },
    update: { data: { timestamp: new Date().toISOString() } },
    create: { id: "last_build_time", data: { timestamp: new Date().toISOString() } },
  });

  await prisma.clusterMetadata.upsert({
    where: { id: "model_info" },
    update: { data: { nClusters, usersCount: allUsers.length } },
    create: { id: "model_info", data: { nClusters, usersCount: allUsers.length } },
  });

  lastBuildTime = new Date();
  console.log(`[KMeans] Built ${nClusters} clusters for ${allUsers.length} users`);
}

async function loadClustersFromDb(): Promise<void> {
  const clusters = await prisma.userCluster.findMany();
  clusterCache.clear();
  clusters.forEach((c: ClusterRecord) => clusterCache.set(c.userId, c.clusterId));

  const metadata = await prisma.clusterMetadata.findUnique({ where: { id: "last_build_time" } });
  if (metadata) {
    lastBuildTime = new Date((metadata.data as { timestamp: string }).timestamp);
  }
  console.log(`[KMeans] Loaded ${clusters.length} cluster assignments`);
}

export async function getUserCluster(userId: string): Promise<number | null> {
  if (clusterCache.has(userId)) return clusterCache.get(userId)!;

  const result = await prisma.userCluster.findUnique({ where: { userId } });
  if (result) {
    clusterCache.set(userId, result.clusterId);
    return result.clusterId;
  }
  return null;
}

export async function getUsersInCluster(clusterId: number, excludeUserId?: string): Promise<string[]> {
  const results = await prisma.userCluster.findMany({
    where: { clusterId },
    select: { userId: true },
  });
  return results.map((r: { userId: string }) => r.userId).filter((id: string) => id !== excludeUserId);
}

export async function getClusterStatus() {
  const metadata = await prisma.clusterMetadata.findMany();
  const lastBuildMeta = metadata.find((m: MetadataRecord) => m.id === "last_build_time");
  const modelInfo = metadata.find((m: MetadataRecord) => m.id === "model_info");

  const distribution: Record<number, number> = {};
  clusterCache.forEach((clusterId) => {
    distribution[clusterId] = (distribution[clusterId] || 0) + 1;
  });

  return {
    enabled: clusterCache.size > 0,
    lastBuild: lastBuildMeta ? (lastBuildMeta.data as { timestamp: string }).timestamp : null,
    nClusters: modelInfo ? (modelInfo.data as { nClusters: number }).nClusters : 0,
    usersClustered: clusterCache.size,
    distribution,
  };
}

export async function initClustering(): Promise<void> {
  try {
    await buildClusters(false);
  } catch (error) {
    console.error("[KMeans] Warning: Could not build clusters:", error);
  }
}
