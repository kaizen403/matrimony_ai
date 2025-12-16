import { Router, Request, Response } from "express";
import type { Router as RouterType } from "express";
import { prisma } from "../lib/prisma.js";
import { hybridSearch, getOppositeGender, type SearchFilters } from "../services/search.js";
import { getUserCluster, getUsersInCluster } from "../services/clustering.js";
import { applyBehaviorFiltering, applyPersonalizationScoring, getUserAnalytics } from "../services/analytics.js";

const router: RouterType = Router();

// Basic match endpoint
router.get("/", async (req: Request, res: Response) => {
  try {
    let query = req.query.query as string | undefined;
    let gender = req.query.gender as string | undefined;
    const userId = req.query.user_id as string | undefined;
    const sameGender = req.query.same_gender === "true";
    const caste = req.query.caste as string | undefined;
    const sect = req.query.sect as string | undefined;
    const religion = req.query.religion as string | undefined;
    const maritalStatus = req.query.marital_status as string | undefined;
    const state = req.query.state as string | undefined;
    // Multi-state support: comma-separated string
    const statesParam = req.query.states as string | undefined;
    const states = statesParam ? statesParam.split(",").map(s => s.trim()).filter(Boolean) : undefined;
    // New filters
    const diet = req.query.diet as string | undefined;
    const minHeight = req.query.min_height ? parseInt(req.query.min_height as string) : undefined;
    const maxHeight = req.query.max_height ? parseInt(req.query.max_height as string) : undefined;

    let minAge = req.query.min_age ? parseInt(req.query.min_age as string) : undefined;
    let maxAge = req.query.max_age ? parseInt(req.query.max_age as string) : undefined;
    const ageTolerance = parseInt(req.query.age_tolerance as string) || 5;
    const topK = Math.min(parseInt(req.query.top_k as string) || 10, 100); // Increased max to 100

    // If user_id provided, use their data for defaults
    if (userId) {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) return res.status(404).json({ error: "user_id not found" });

      if (!gender) gender = user.gender ?? undefined;
      if (minAge === undefined && maxAge === undefined && user.age) {
        minAge = Math.max(18, user.age - ageTolerance);
        maxAge = user.age + ageTolerance;
      }
      if (!query) {
        query = user.partnerPreference || user.about || "looking for suitable partner";
      }
    }

    if (!query) query = "looking for suitable partner";

    const filters: SearchFilters = {
      gender,
      matchOppositeGender: !sameGender,
      caste,
      sect,
      religion,
      maritalStatus,
      state: states && states.length > 0 ? undefined : state, // Use single state if no multi-state
      states: states && states.length > 0 ? states : undefined, // Use multi-state
      diet,
      minHeight,
      maxHeight,
      minAge,
      maxAge,
      excludeUserId: userId,
    };

    console.log("[Match] Filters applied:", JSON.stringify(filters, null, 2));

    const startTime = Date.now();
    let { results, candidateCount } = await hybridSearch(query, filters, topK);

    // FALLBACK: If too few results, progressively relax filters
    if (results.length < 20 && candidateCount < topK) {
      console.log(`[Match] Low results (${results.length}), trying relaxed filters...`);

      // Stage 1: Relax state filter (keep religion, expand age)
      const relaxedFilters1: SearchFilters = {
        ...filters,
        states: undefined, // Remove state filter
        state: undefined,
        minAge: minAge ? Math.max(18, minAge - 3) : undefined,
        maxAge: maxAge ? maxAge + 3 : undefined,
      };

      const { results: relaxed1, candidateCount: count1 } = await hybridSearch(query, relaxedFilters1, topK);

      // Merge results, keeping originals first (they're better matches)
      const existingIds = new Set(results.map(r => r._id));
      const newResults = relaxed1.filter(r => !existingIds.has(r._id));
      results = [...results, ...newResults].slice(0, topK);
      candidateCount = Math.max(candidateCount, count1);

      console.log(`[Match] After relaxing state: ${results.length} results from ${count1} candidates`);

      // Stage 2: If still low, also relax caste
      if (results.length < 20) {
        const relaxedFilters2: SearchFilters = {
          ...relaxedFilters1,
          caste: undefined, // Remove caste filter
        };

        const { results: relaxed2, candidateCount: count2 } = await hybridSearch(query, relaxedFilters2, topK);

        const existingIds2 = new Set(results.map(r => r._id));
        const newResults2 = relaxed2.filter(r => !existingIds2.has(r._id));
        results = [...results, ...newResults2].slice(0, topK);
        candidateCount = Math.max(candidateCount, count2);

        console.log(`[Match] After relaxing caste: ${results.length} results from ${count2} candidates`);
      }
    }

    const elapsed = Date.now() - startTime;

    console.log(`[Match] Found ${candidateCount} candidates, returned ${results.length} results in ${elapsed}ms`);

    // Build response filters
    const appliedFilters: Record<string, unknown> = {};
    if (filters.gender) {
      appliedFilters.Gender = !sameGender ? getOppositeGender(filters.gender) : filters.gender;
    }
    if (filters.caste) appliedFilters.Caste = filters.caste;
    if (filters.sect) appliedFilters.Sect = filters.sect;
    if (filters.religion) appliedFilters.Religion = filters.religion;
    if (filters.maritalStatus) appliedFilters.Marital_Status = filters.maritalStatus;
    if (filters.state) appliedFilters.State = filters.state;
    if (filters.states) appliedFilters.States = filters.states;
    if (filters.diet) appliedFilters.Diet = filters.diet;
    if (minAge !== undefined || maxAge !== undefined) {
      appliedFilters.Age = {};
      if (minAge !== undefined) (appliedFilters.Age as Record<string, number>)["$gte"] = minAge;
      if (maxAge !== undefined) (appliedFilters.Age as Record<string, number>)["$lte"] = maxAge;
    }
    if (minHeight !== undefined || maxHeight !== undefined) {
      appliedFilters.Height = {};
      if (minHeight !== undefined) (appliedFilters.Height as Record<string, number>)["$gte"] = minHeight;
      if (maxHeight !== undefined) (appliedFilters.Height as Record<string, number>)["$lte"] = maxHeight;
    }

    res.json({
      query,
      filters: appliedFilters,
      candidates: candidateCount,
      took_ms: elapsed,
      results,
    });
  } catch (error) {
    console.error("Match error:", error);
    res.status(500).json({ error: "Search failed" });
  }
});

// Personalized match endpoint
router.get("/personalized", async (req: Request, res: Response) => {
  try {
    const userId = req.query.user_id as string;
    const topK = Math.min(parseInt(req.query.top_k as string) || 10, 50);

    if (!userId) return res.status(400).json({ error: "user_id required" });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: "user_id not found" });

    const query = user.partnerPreference || user.about || "looking for suitable partner";
    const minAge = user.age ? Math.max(18, user.age - 5) : 18;
    const maxAge = user.age ? user.age + 5 : 80;

    const filters: SearchFilters = {
      gender: user.gender ?? undefined,
      matchOppositeGender: true,
      minAge,
      maxAge,
      excludeUserId: userId,
    };

    const startTime = Date.now();
    const { results: rawResults, candidateCount } = await hybridSearch(query, filters, topK * 3);

    const analytics = await getUserAnalytics(userId);
    const scoredResults = await applyPersonalizationScoring(rawResults, userId);
    const results = scoredResults.slice(0, topK);

    const elapsed = Date.now() - startTime;

    res.json({
      query,
      user_id: userId,
      filters: { Gender: getOppositeGender(user.gender || ""), Age: { $gte: minAge, $lte: maxAge } },
      candidates: candidateCount,
      personalized: true,
      behavior_data_points: analytics.totalViews,
      took_ms: elapsed,
      results,
    });
  } catch (error) {
    console.error("Personalized match error:", error);
    res.status(500).json({ error: "Search failed" });
  }
});

// Advanced 3-stage matching pipeline
router.get("/advanced", async (req: Request, res: Response) => {
  try {
    const userId = req.query.user_id as string;
    const topK = Math.min(parseInt(req.query.top_k as string) || 10, 50);

    if (!userId) return res.status(400).json({ error: "user_id required" });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: "user_id not found" });

    const startTime = Date.now();
    const stageTimes: Record<string, number> = {};

    // Stage 1: Clustering
    const stage1Start = Date.now();
    const userCluster = await getUserCluster(userId);
    let clusterUserIds: string[] = [];
    if (userCluster !== null) {
      clusterUserIds = await getUsersInCluster(userCluster, userId);
    }
    if (clusterUserIds.length < 5) {
      const allUsers = await prisma.user.findMany({ select: { id: true } });
      clusterUserIds = allUsers.map((u: { id: string }) => u.id).filter((id: string) => id !== userId);
    }
    stageTimes.stage1_clustering_ms = Date.now() - stage1Start;

    // Stage 2: RAG Search
    const stage2Start = Date.now();
    const query = user.partnerPreference || user.about || "looking for suitable partner";
    const minAge = user.age ? Math.max(18, user.age - 5) : 18;
    const maxAge = user.age ? user.age + 5 : 80;

    const filters: SearchFilters = {
      gender: user.gender ?? undefined,
      matchOppositeGender: true,
      minAge,
      maxAge,
      excludeUserId: userId,
    };

    const { results: rawResults, candidateCount } = await hybridSearch(query, filters, Math.min(topK * 3, 30));
    stageTimes.stage2_rag_ms = Date.now() - stage2Start;

    // Stage 3: Behavior filtering
    const stage3Start = Date.now();
    const analytics = await getUserAnalytics(userId);
    const behaviorResults = await applyBehaviorFiltering(rawResults, userId);
    const results = behaviorResults.slice(0, topK);
    stageTimes.stage3_behavior_ms = Date.now() - stage3Start;

    const elapsed = Date.now() - startTime;

    res.json({
      query,
      user_id: userId,
      user_cluster: userCluster,
      filters: { Gender: getOppositeGender(user.gender || ""), Age: { $gte: minAge, $lte: maxAge } },
      candidates: candidateCount,
      cluster_size: clusterUserIds.length,
      personalized: true,
      advanced_pipeline: true,
      behavior_data_points: analytics.totalViews,
      stage_times: stageTimes,
      total_ms: elapsed,
      results,
    });
  } catch (error) {
    console.error("Advanced match error:", error);
    res.status(500).json({ error: "Search failed" });
  }
});

/**
 * GET /match/likes/:userId - Get user's liked profiles with match percentage
 */
router.get("/likes/:userId", async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { likedProfileIds } = req.query;

    if (!likedProfileIds) {
      return res.status(400).json({ error: "likedProfileIds query param required (comma-separated)" });
    }

    const ids = (likedProfileIds as string).split(",").filter(Boolean);
    if (ids.length === 0) {
      return res.json({ matches: [] });
    }

    // Get user's preferences
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const searchProfile = await prisma.searchProfile.findUnique({ where: { userId } });

    // Get liked profiles
    const likedProfiles = await prisma.user.findMany({
      where: { id: { in: ids } },
    });

    // Calculate match percentage for each
    const matches = likedProfiles.map(profile => {
      let matchScore = 0;
      let factors = 0;

      // Religion match (20%)
      if (searchProfile?.religion && profile.religion) {
        factors++;
        if (searchProfile.religion.toLowerCase() === profile.religion.toLowerCase()) {
          matchScore += 20;
        }
      }

      // Caste match (15%)
      if (searchProfile?.caste && profile.caste) {
        factors++;
        if (searchProfile.caste.toLowerCase() === profile.caste.toLowerCase()) {
          matchScore += 15;
        }
      }

      // Age in range (15%)
      if ((searchProfile?.minAge || searchProfile?.maxAge) && profile.age) {
        factors++;
        const minAge = searchProfile.minAge || 18;
        const maxAge = searchProfile.maxAge || 100;
        if (profile.age >= minAge && profile.age <= maxAge) {
          matchScore += 15;
        } else {
          // Partial score for close ages
          const ageDiff = profile.age < minAge ? (minAge - profile.age) : (profile.age - maxAge);
          matchScore += Math.max(0, 15 * (1 - ageDiff / 10));
        }
      }

      // State match (10%)
      const preferredStates = searchProfile?.states && searchProfile.states.length > 0
        ? searchProfile.states
        : searchProfile?.state ? [searchProfile.state] : [];
      if (preferredStates.length > 0 && profile.state) {
        factors++;
        if (preferredStates.map(s => s.toLowerCase()).includes(profile.state.toLowerCase())) {
          matchScore += 10;
        }
      }

      // If no factors matched, give base score
      if (factors === 0) {
        matchScore = 70; // Default "compatible" score
      } else {
        // Normalize to 100%
        const maxPossible = factors * 15; // Approximate max per factor
        matchScore = Math.min(100, Math.round((matchScore / maxPossible) * 100 + 50));
      }

      return {
        _id: profile.id,
        Name: profile.name,
        Age: profile.age,
        Gender: profile.gender,
        Religion: profile.religion,
        Caste: profile.caste,
        State: profile.state,
        Education: profile.education,
        Occupation: profile.occupation,
        Marital_Status: profile.maritalStatus,
        About: profile.about,
        matchPercentage: Math.min(99, Math.max(60, matchScore)), // Keep between 60-99%
      };
    });

    // Sort by match percentage
    matches.sort((a, b) => b.matchPercentage - a.matchPercentage);

    res.json({ matches, total: matches.length });
  } catch (error) {
    console.error("Get likes error:", error);
    res.status(500).json({ error: "Failed to get likes" });
  }
});

export default router;
