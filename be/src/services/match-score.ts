/**
 * Match Score Service
 * Calculates weighted match percentage between user preferences and a profile
 */

export interface UserPreferences {
    religion?: string;
    caste?: string;
    minAge?: number;
    maxAge?: number;
    state?: string;
    states?: string[];
    education?: string;
    diet?: string;
    maritalStatus?: string;
    minHeight?: number;
    maxHeight?: number;
}

export interface ProfileData {
    religion?: string | null;
    caste?: string | null;
    age?: number;
    state?: string | null;
    education?: string | null;
    diet?: string | null;
    maritalStatus?: string | null;
    height?: number | null;
}

// Weights for each factor (must sum to 1.0)
const WEIGHTS = {
    religion: 0.20,      // 20%
    caste: 0.15,         // 15%
    age: 0.15,           // 15%
    state: 0.10,         // 10%
    education: 0.10,     // 10%
    diet: 0.10,          // 10%
    vectorSimilarity: 0.20, // 20% (passed in separately)
};

/**
 * Calculate match score between user preferences and a profile
 * @param prefs User's search preferences
 * @param profile Target profile data
 * @param vectorSimilarity Optional vector similarity score (0-1)
 * @returns Match score between 0 and 100
 */
export function calculateMatchScore(
    prefs: UserPreferences,
    profile: ProfileData,
    vectorSimilarity: number = 0
): number {
    let score = 0;
    let applicableWeight = 0;

    // Religion match
    if (prefs.religion && profile.religion) {
        applicableWeight += WEIGHTS.religion;
        if (prefs.religion.toLowerCase() === profile.religion.toLowerCase()) {
            score += WEIGHTS.religion;
        }
    }

    // Caste match
    if (prefs.caste && profile.caste) {
        applicableWeight += WEIGHTS.caste;
        if (prefs.caste.toLowerCase() === profile.caste.toLowerCase()) {
            score += WEIGHTS.caste;
        }
    }

    // Age in range
    if ((prefs.minAge || prefs.maxAge) && profile.age) {
        applicableWeight += WEIGHTS.age;
        const minAge = prefs.minAge || 18;
        const maxAge = prefs.maxAge || 100;
        if (profile.age >= minAge && profile.age <= maxAge) {
            score += WEIGHTS.age;
        } else {
            // Partial score for close ages
            const ageDiff = profile.age < minAge ? (minAge - profile.age) : (profile.age - maxAge);
            const partialScore = Math.max(0, 1 - (ageDiff / 10)); // Lose 10% per year off range
            score += WEIGHTS.age * partialScore;
        }
    }

    // State match (supports multi-state)
    if ((prefs.state || (prefs.states && prefs.states.length > 0)) && profile.state) {
        applicableWeight += WEIGHTS.state;
        const preferredStates = prefs.states && prefs.states.length > 0
            ? prefs.states.map(s => s.toLowerCase())
            : [prefs.state?.toLowerCase()].filter(Boolean);

        if (preferredStates.includes(profile.state.toLowerCase())) {
            score += WEIGHTS.state;
        }
    }

    // Education match
    if (prefs.education && profile.education) {
        applicableWeight += WEIGHTS.education;
        if (prefs.education.toLowerCase() === profile.education.toLowerCase()) {
            score += WEIGHTS.education;
        } else {
            // Partial match for similar education levels
            score += WEIGHTS.education * 0.5;
        }
    }

    // Diet match
    if (prefs.diet && profile.diet) {
        applicableWeight += WEIGHTS.diet;
        if (prefs.diet.toLowerCase() === profile.diet.toLowerCase()) {
            score += WEIGHTS.diet;
        }
    }

    // Vector similarity (always applies if provided)
    if (vectorSimilarity > 0) {
        applicableWeight += WEIGHTS.vectorSimilarity;
        score += WEIGHTS.vectorSimilarity * vectorSimilarity;
    }

    // Normalize: if no preferences set, use vector similarity only
    if (applicableWeight === 0) {
        return Math.round(vectorSimilarity * 100);
    }

    // Calculate percentage
    const matchPercentage = (score / applicableWeight) * 100;
    return Math.round(Math.min(100, Math.max(0, matchPercentage)));
}

/**
 * Learn patterns from liked profiles
 * Returns updates to apply to search preferences
 */
export function learnFromLikedProfiles(profiles: ProfileData[]): Partial<UserPreferences> {
    if (profiles.length === 0) return {};

    const patterns: {
        religions: Record<string, number>;
        castes: Record<string, number>;
        states: Record<string, number>;
        educations: Record<string, number>;
        diets: Record<string, number>;
        maritalStatuses: Record<string, number>;
        ages: number[];
        heights: number[];
    } = {
        religions: {},
        castes: {},
        states: {},
        educations: {},
        diets: {},
        maritalStatuses: {},
        ages: [],
        heights: [],
    };

    // Collect patterns
    for (const profile of profiles) {
        if (profile.religion) {
            patterns.religions[profile.religion] = (patterns.religions[profile.religion] || 0) + 1;
        }
        if (profile.caste) {
            patterns.castes[profile.caste] = (patterns.castes[profile.caste] || 0) + 1;
        }
        if (profile.state) {
            patterns.states[profile.state] = (patterns.states[profile.state] || 0) + 1;
        }
        if (profile.education) {
            patterns.educations[profile.education] = (patterns.educations[profile.education] || 0) + 1;
        }
        if (profile.diet) {
            patterns.diets[profile.diet] = (patterns.diets[profile.diet] || 0) + 1;
        }
        if (profile.maritalStatus) {
            patterns.maritalStatuses[profile.maritalStatus] = (patterns.maritalStatuses[profile.maritalStatus] || 0) + 1;
        }
        if (profile.age) {
            patterns.ages.push(profile.age);
        }
        if (profile.height) {
            patterns.heights.push(profile.height);
        }
    }

    // Determine updates (threshold: 50% of likes share the value)
    const threshold = profiles.length * 0.5;
    const updates: Partial<UserPreferences> = {};

    // Find dominant values
    const findDominant = (counts: Record<string, number>) => {
        const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        return sorted[0] && sorted[0][1] >= threshold ? sorted[0][0] : undefined;
    };

    const religion = findDominant(patterns.religions);
    if (religion) updates.religion = religion;

    const caste = findDominant(patterns.castes);
    if (caste) updates.caste = caste;

    // For states, collect all with significant presence
    const significantStates = Object.entries(patterns.states)
        .filter(([_, count]) => count >= Math.max(1, profiles.length * 0.3))
        .map(([state]) => state);
    if (significantStates.length > 0) updates.states = significantStates;

    const education = findDominant(patterns.educations);
    if (education) updates.education = education;

    const diet = findDominant(patterns.diets);
    if (diet) updates.diet = diet;

    const maritalStatus = findDominant(patterns.maritalStatuses);
    if (maritalStatus) updates.maritalStatus = maritalStatus;

    // Calculate age range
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

    return updates;
}
