import { Router, Request, Response } from "express";
import type { Router as RouterType } from "express";
import { prisma } from "../lib/prisma.js";

const router: RouterType = Router();

/**
 * GET /search-profile/:userId - Get user's saved search profile
 */
router.get("/:userId", async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;

        const profile = await prisma.searchProfile.findUnique({
            where: { userId },
        });

        if (!profile) {
            // Return empty profile with defaults if none exists
            return res.json({
                exists: false,
                profile: {
                    userId,
                    name: "Default",
                    minAge: null,
                    maxAge: null,
                    ageTolerance: 5,
                    caste: null,
                    sect: null,
                    religion: null,
                    maritalStatus: null,
                    state: null,
                    preferenceText: null,
                    lastOffset: 0,
                    viewedResultIds: [],
                },
            });
        }

        res.json({
            exists: true,
            profile,
        });
    } catch (error) {
        console.error("Get search profile error:", error);
        res.status(500).json({ error: "Failed to get search profile" });
    }
});

/**
 * POST /search-profile/:userId - Create or update search profile
 */
router.post("/:userId", async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const {
            name,
            minAge,
            maxAge,
            ageTolerance,
            caste,
            sect,
            religion,
            maritalStatus,
            state,
            preferenceText,
        } = req.body;

        // Verify user exists
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        const profile = await prisma.searchProfile.upsert({
            where: { userId },
            create: {
                userId,
                name: name || "Default",
                minAge: minAge ? parseInt(minAge) : null,
                maxAge: maxAge ? parseInt(maxAge) : null,
                ageTolerance: ageTolerance ? parseInt(ageTolerance) : 5,
                caste: caste || null,
                sect: sect || null,
                religion: religion || null,
                maritalStatus: maritalStatus || null,
                state: state || null,
                preferenceText: preferenceText || null,
            },
            update: {
                name: name || undefined,
                minAge: minAge !== undefined ? (minAge ? parseInt(minAge) : null) : undefined,
                maxAge: maxAge !== undefined ? (maxAge ? parseInt(maxAge) : null) : undefined,
                ageTolerance: ageTolerance !== undefined ? parseInt(ageTolerance) : undefined,
                caste: caste !== undefined ? (caste || null) : undefined,
                sect: sect !== undefined ? (sect || null) : undefined,
                religion: religion !== undefined ? (religion || null) : undefined,
                maritalStatus: maritalStatus !== undefined ? (maritalStatus || null) : undefined,
                state: state !== undefined ? (state || null) : undefined,
                preferenceText: preferenceText !== undefined ? (preferenceText || null) : undefined,
            },
        });

        res.json({
            success: true,
            message: "Search profile saved",
            profile,
        });
    } catch (error) {
        console.error("Save search profile error:", error);
        res.status(500).json({ error: "Failed to save search profile" });
    }
});

/**
 * PUT /search-profile/:userId/progress - Update search progress (viewed results, offset)
 */
router.put("/:userId/progress", async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const { lastResultIds, viewedResultId, lastOffset } = req.body;

        const existingProfile = await prisma.searchProfile.findUnique({
            where: { userId },
        });

        if (!existingProfile) {
            return res.status(404).json({ error: "Search profile not found. Save preferences first." });
        }

        const updateData: any = {
            lastSearchAt: new Date(),
        };

        if (lastResultIds !== undefined) {
            updateData.lastResultIds = lastResultIds;
        }

        if (lastOffset !== undefined) {
            updateData.lastOffset = parseInt(lastOffset);
        }

        // Add viewed result to the list (dedup)
        if (viewedResultId) {
            const currentViewed = existingProfile.viewedResultIds || [];
            if (!currentViewed.includes(viewedResultId)) {
                updateData.viewedResultIds = [...currentViewed, viewedResultId];
            }
        }

        const profile = await prisma.searchProfile.update({
            where: { userId },
            data: updateData,
        });

        res.json({
            success: true,
            message: "Search progress updated",
            profile,
        });
    } catch (error) {
        console.error("Update search progress error:", error);
        res.status(500).json({ error: "Failed to update search progress" });
    }
});

/**
 * DELETE /search-profile/:userId/reset - Reset search progress (keep preferences, clear viewed)
 */
router.delete("/:userId/reset", async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;

        const profile = await prisma.searchProfile.update({
            where: { userId },
            data: {
                lastSearchAt: null,
                lastResultIds: [],
                viewedResultIds: [],
                lastOffset: 0,
            },
        });

        res.json({
            success: true,
            message: "Search progress reset. Preferences preserved.",
            profile,
        });
    } catch (error) {
        console.error("Reset search progress error:", error);
        res.status(500).json({ error: "Failed to reset search progress" });
    }
});

/**
 * DELETE /search-profile/:userId - Delete entire search profile
 */
router.delete("/:userId", async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;

        await prisma.searchProfile.delete({
            where: { userId },
        });

        res.json({
            success: true,
            message: "Search profile deleted",
        });
    } catch (error) {
        console.error("Delete search profile error:", error);
        res.status(500).json({ error: "Failed to delete search profile" });
    }
});

/**
 * POST /search-profile/:userId/learn - Learn from liked profiles and update preferences
 * Analyzes liked profiles to find common patterns and updates the search profile
 */
router.post("/:userId/learn", async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const { likedProfileIds } = req.body;

        if (!likedProfileIds || !Array.isArray(likedProfileIds) || likedProfileIds.length === 0) {
            return res.status(400).json({ error: "likedProfileIds array required" });
        }

        // Fetch the liked profiles
        const likedProfiles = await prisma.user.findMany({
            where: { id: { in: likedProfileIds } },
        });

        if (likedProfiles.length === 0) {
            return res.status(404).json({ error: "No profiles found" });
        }

        // Analyze patterns in liked profiles (ALL factors)
        const patterns: {
            castes: Record<string, number>;
            states: Record<string, number>;
            religions: Record<string, number>;
            educations: Record<string, number>;
            occupations: Record<string, number>;
            diets: Record<string, number>;
            maritalStatuses: Record<string, number>;
            ages: number[];
            heights: number[];
        } = {
            castes: {},
            states: {},
            religions: {},
            educations: {},
            occupations: {},
            diets: {},
            maritalStatuses: {},
            ages: [],
            heights: [],
        };

        for (const profile of likedProfiles) {
            if (profile.caste) patterns.castes[profile.caste] = (patterns.castes[profile.caste] || 0) + 1;
            if (profile.state) patterns.states[profile.state] = (patterns.states[profile.state] || 0) + 1;
            if (profile.religion) patterns.religions[profile.religion] = (patterns.religions[profile.religion] || 0) + 1;
            if (profile.education) patterns.educations[profile.education] = (patterns.educations[profile.education] || 0) + 1;
            if (profile.occupation) patterns.occupations[profile.occupation] = (patterns.occupations[profile.occupation] || 0) + 1;
            if (profile.diet) patterns.diets[profile.diet] = (patterns.diets[profile.diet] || 0) + 1;
            if (profile.maritalStatus) patterns.maritalStatuses[profile.maritalStatus] = (patterns.maritalStatuses[profile.maritalStatus] || 0) + 1;
            if (profile.age) patterns.ages.push(profile.age);
            if (profile.height) patterns.heights.push(profile.height);
        }

        // Find most common values (if >40% of likes share a value)
        const threshold = likedProfiles.length * 0.4;
        const updates: any = {};

        const findDominant = (counts: Record<string, number>) => {
            const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
            return sorted[0] && sorted[0][1] >= threshold ? sorted[0][0] : undefined;
        };

        // Find dominant values for each factor
        const topCaste = findDominant(patterns.castes);
        if (topCaste) updates.caste = topCaste;

        const topReligion = findDominant(patterns.religions);
        if (topReligion) updates.religion = topReligion;

        // For states, collect all with significant presence (30%+)
        const significantStates = Object.entries(patterns.states)
            .filter(([_, count]) => count >= Math.max(1, likedProfiles.length * 0.3))
            .map(([state]) => state);
        if (significantStates.length > 0) updates.states = significantStates;

        const topDiet = findDominant(patterns.diets);
        if (topDiet) updates.diet = topDiet;

        const topMaritalStatus = findDominant(patterns.maritalStatuses);
        if (topMaritalStatus) updates.maritalStatus = topMaritalStatus;

        // Calculate age range from liked profiles
        if (patterns.ages.length > 0) {
            const avgAge = Math.round(patterns.ages.reduce((a, b) => a + b, 0) / patterns.ages.length);
            updates.minAge = Math.max(18, avgAge - 5);
            updates.maxAge = avgAge + 5;
        }

        // Calculate height range
        if (patterns.heights.length > 0) {
            const avgHeight = Math.round(patterns.heights.reduce((a, b) => a + b, 0) / patterns.heights.length);
            updates.minHeight = Math.max(140, avgHeight - 15);
            updates.maxHeight = avgHeight + 15;
        }

        // Update search profile if there are updates
        if (Object.keys(updates).length > 0) {
            const profile = await prisma.searchProfile.upsert({
                where: { userId },
                create: {
                    userId,
                    ...updates,
                },
                update: updates,
            });

            res.json({
                success: true,
                message: "Search profile updated based on liked profiles",
                patternsFound: {
                    likes: likedProfiles.length,
                    factors: Object.keys(patterns).length,
                    updates,
                },
                profile,
            });
        } else {
            res.json({
                success: true,
                message: "Not enough pattern data to update preferences",
                patternsFound: {
                    likes: likedProfiles.length,
                    updates: {},
                },
            });
        }
    } catch (error) {
        console.error("Learn from likes error:", error);
        res.status(500).json({ error: "Failed to learn from likes" });
    }
});

export default router;
