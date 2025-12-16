import { prisma } from "../lib/prisma.js";
import type { SearchResult } from "./search.js";
import { toFrontendFormat } from "./search.js";

// Inline types
interface AnalyticsRecord {
  viewerId: string;
  viewedProfileId: string;
  timeSpentSeconds: number;
  interactionType: string;
  timestamp: Date;
}

interface UserRecord {
  id: string;
  age: number | null;
  gender: string | null;
  caste: string | null;
  sect: string | null;
  religion: string | null;
  state: string | null;
}

export interface TrackViewInput {
  viewerId: string;
  viewedProfileId: string;
  timeSpentSeconds: number;
  interactionType?: string;
}

export async function trackProfileView(input: TrackViewInput): Promise<void> {
  await prisma.userAnalytics.create({
    data: {
      viewerId: input.viewerId,
      viewedProfileId: input.viewedProfileId,
      timeSpentSeconds: input.timeSpentSeconds,
      interactionType: input.interactionType ?? "view",
    },
  });
}

export async function getUserAnalytics(userId: string) {
  const views = await prisma.userAnalytics.findMany({
    where: { viewerId: userId },
    orderBy: { timestamp: "desc" },
    take: 100,
  });
  
  const totalViews = views.length;
  const avgTimeSpent = totalViews > 0
    ? views.reduce((sum: number, v: AnalyticsRecord) => sum + v.timeSpentSeconds, 0) / totalViews
    : 0;
  
  const profileCounts: Record<string, number> = {};
  views.forEach((v: AnalyticsRecord) => {
    profileCounts[v.viewedProfileId] = (profileCounts[v.viewedProfileId] || 0) + 1;
  });
  
  const topViewedProfiles = Object.entries(profileCounts)
    .map(([profileId, count]) => ({ profileId, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
  
  return {
    userId,
    totalViews,
    avgTimeSpent: Math.round(avgTimeSpent * 100) / 100,
    topViewedProfiles,
    recentViews: views.slice(0, 20),
  };
}

export async function getUserEngagementData(userId: string) {
  const views = await prisma.userAnalytics.findMany({
    where: { viewerId: userId },
    take: 100,
  });
  
  const engagementMap = new Map<string, { time: number; views: number; likes: number }>();
  
  views.forEach((v: AnalyticsRecord) => {
    const existing = engagementMap.get(v.viewedProfileId) || { time: 0, views: 0, likes: 0 };
    existing.time += v.timeSpentSeconds;
    existing.views += 1;
    if (v.interactionType === "like") existing.likes += 1;
    engagementMap.set(v.viewedProfileId, existing);
  });
  
  return engagementMap;
}

export async function applyBehaviorFiltering(
  candidates: SearchResult[],
  userId: string
): Promise<SearchResult[]> {
  const engagementMap = await getUserEngagementData(userId);
  
  if (engagementMap.size === 0) {
    return candidates.map(c => ({ ...c, behaviorScore: 1.0 }));
  }
  
  const highEngagementIds = Array.from(engagementMap.entries())
    .filter(([_, data]) => data.time > 30 || data.likes > 0)
    .map(([id, _]) => id);
  
  const engagedProfiles = highEngagementIds.length > 0
    ? await prisma.user.findMany({
        where: { id: { in: highEngagementIds.slice(0, 10) } },
      })
    : [];
  
  const scoredCandidates = candidates.map(candidate => {
    let score = 1.0;
    
    const engagement = engagementMap.get(candidate._id);
    if (engagement) {
      score += Math.min(engagement.time / 300, 0.3);
      score += engagement.likes > 0 ? 0.5 : 0;
    }
    
    if (engagedProfiles.length > 0) {
      let similarityScore = 0;
      engagedProfiles.forEach((engaged: UserRecord) => {
        if (engaged.caste === candidate.Caste) similarityScore += 0.15;
        if (engaged.state === candidate.State) similarityScore += 0.15;
        if (engaged.sect === candidate.Sect) similarityScore += 0.1;
        if (engaged.religion === candidate.Religion) similarityScore += 0.1;
        if (Math.abs((engaged.age ?? 30) - (candidate.Age ?? 30)) <= 5) similarityScore += 0.1;
      });
      score += similarityScore / engagedProfiles.length;
    }
    
    return { ...candidate, behavior_score: Math.round(score * 1000) / 1000 };
  });
  
  scoredCandidates.sort((a, b) => (b.behavior_score ?? 1) - (a.behavior_score ?? 1));
  return scoredCandidates;
}

export async function applyPersonalizationScoring(
  candidates: SearchResult[],
  userId: string
): Promise<SearchResult[]> {
  const engagementMap = await getUserEngagementData(userId);
  
  if (engagementMap.size === 0) return candidates;
  
  const highEngagementIds = Array.from(engagementMap.entries())
    .filter(([_, data]) => data.time > 30 || data.likes > 0)
    .map(([id, _]) => id)
    .slice(0, 5);
  
  const engagedProfiles = highEngagementIds.length > 0
    ? await prisma.user.findMany({ where: { id: { in: highEngagementIds } } })
    : [];
  
  const scoredCandidates = candidates.map(candidate => {
    let baseScore = 1.0;
    
    const engagement = engagementMap.get(candidate._id);
    if (engagement) {
      baseScore += Math.min(engagement.time / 300, 0.2);
      baseScore += engagement.likes > 0 ? 0.3 : 0;
    }
    
    if (engagedProfiles.length > 0) {
      let similarityBoost = 0;
      engagedProfiles.forEach((engaged: UserRecord) => {
        if (engaged.caste === candidate.Caste) similarityBoost += 0.1;
        if (engaged.state === candidate.State) similarityBoost += 0.1;
        if (engaged.sect === candidate.Sect) similarityBoost += 0.05;
        if (engaged.religion === candidate.Religion) similarityBoost += 0.05;
      });
      baseScore += similarityBoost;
    }
    
    return { ...candidate, personalization_score: Math.round(baseScore * 1000) / 1000 };
  });
  
  scoredCandidates.sort((a, b) => (b.personalization_score ?? 1) - (a.personalization_score ?? 1));
  return scoredCandidates;
}
