import { Router, Request, Response } from "express";
import type { Router as RouterType } from "express";
import { z } from "zod";
import { trackProfileView, getUserAnalytics } from "../services/analytics.js";
import { buildClusters, getClusterStatus } from "../services/clustering.js";

const router: RouterType = Router();

const profileViewSchema = z.object({
  viewer_id: z.string().uuid(),
  viewed_profile_id: z.string().uuid(),
  time_spent_seconds: z.number().int().min(0),
  interaction_type: z.enum(["view", "like", "skip"]).default("view"),
});

// Track profile view
router.post("/track", async (req: Request, res: Response) => {
  try {
    const parsed = profileViewSchema.parse(req.body);
    
    await trackProfileView({
      viewerId: parsed.viewer_id,
      viewedProfileId: parsed.viewed_profile_id,
      timeSpentSeconds: parsed.time_spent_seconds,
      interactionType: parsed.interaction_type,
    });
    
    res.json({
      status: "tracked",
      viewer_id: parsed.viewer_id,
      viewed_profile_id: parsed.viewed_profile_id,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: "Failed to track view" });
  }
});

// Get user analytics
router.get("/user/:userId", async (req: Request, res: Response) => {
  try {
    const analytics = await getUserAnalytics(req.params.userId);
    
    res.json({
      user_id: analytics.userId,
      total_views: analytics.totalViews,
      avg_time_spent: analytics.avgTimeSpent,
      top_viewed_profiles: analytics.topViewedProfiles.map(p => ({
        profile_id: p.profileId,
        count: p.count,
      })),
      recent_views: analytics.recentViews,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to get analytics" });
  }
});

export default router;

// Clusters router
export const clustersRouter: RouterType = Router();

clustersRouter.post("/rebuild", async (_req: Request, res: Response) => {
  try {
    await buildClusters(true);
    const status = await getClusterStatus();
    
    res.json({
      status: "success",
      message: "Clusters rebuilt successfully",
      total_users: status.usersClustered,
      n_clusters: status.nClusters,
      users_clustered: status.usersClustered,
    });
  } catch (error) {
    res.status(500).json({ error: "Cluster rebuild failed" });
  }
});

clustersRouter.get("/status", async (_req: Request, res: Response) => {
  const status = await getClusterStatus();
  
  res.json({
    clustering_enabled: status.enabled,
    last_build: status.lastBuild,
    n_clusters: status.nClusters,
    users_clustered: status.usersClustered,
    cluster_distribution: status.distribution,
    model_cached: status.enabled,
  });
});
