import { prisma } from "../lib/prisma.js";
import { generateEmbedding, buildUserText } from "./embeddings.js";

export interface SearchFilters {
  gender?: string;
  matchOppositeGender?: boolean;
  caste?: string;
  sect?: string;
  religion?: string;
  maritalStatus?: string;
  state?: string;
  states?: string[]; // Multi-state support
  diet?: string;
  minHeight?: number;
  maxHeight?: number;
  minAge?: number;
  maxAge?: number;
  excludeUserId?: string;
}

// Frontend-compatible format (MongoDB style)
export interface SearchResult {
  _id: string;
  Name?: string | null;
  Age: number;
  Gender: string;
  Marital_Status?: string | null;
  Caste?: string | null;
  Sect?: string | null;
  Religion?: string | null;
  State?: string | null;
  City?: string | null;
  Education?: string | null;
  Occupation?: string | null;
  About?: string | null;
  Partner_Preference?: string | null;
  // New fields
  Height?: number | null;
  Diet?: string | null;
  Income?: string | null;
  Mother_Tongue?: string | null;
  content?: string;
  similarity?: number;
  behavior_score?: number;
  personalization_score?: number;
}

/**
 * Convert DB user to frontend-compatible format
 */
export function toFrontendFormat(user: any): SearchResult {
  return {
    _id: user.id || user._id,
    Name: user.name || user.Name,
    Age: user.age || user.Age,
    Gender: user.gender || user.Gender,
    Marital_Status: user.maritalStatus || user.marital_status || user.Marital_Status,
    Caste: user.caste || user.Caste,
    Sect: user.sect || user.Sect,
    Religion: user.religion || user.Religion,
    State: user.state || user.State,
    City: user.city || user.City,
    Education: user.education || user.Education,
    Occupation: user.occupation || user.Occupation,
    About: user.about || user.About,
    Partner_Preference: user.partnerPreference || user.partner_preference || user.Partner_Preference,
    // New fields
    Height: user.height || user.Height,
    Diet: user.diet || user.Diet,
    Income: user.income || user.Income,
    Mother_Tongue: user.motherTongue || user.mother_tongue || user.Mother_Tongue,
    content: user.content,
    similarity: user.similarity,
    behavior_score: user.behavior_score || user.behaviorScore,
    personalization_score: user.personalization_score || user.personalizationScore,
  };
}

/**
 * Get opposite gender for matching
 */
export function getOppositeGender(gender: string): string {
  const g = gender.toLowerCase();
  if (g === "male") return "Female";
  if (g === "female") return "Male";
  return gender;
}

/**
 * Hybrid search: combines vector similarity with scalar filters
 */
export async function hybridSearch(
  queryText: string,
  filters: SearchFilters,
  topK: number = 10
): Promise<{ results: SearchResult[]; candidateCount: number }> {
  // Build where clause for filtering
  const where: any = {};

  if (filters.gender) {
    where.gender = filters.matchOppositeGender !== false
      ? getOppositeGender(filters.gender)
      : filters.gender;
  }
  if (filters.caste) where.caste = filters.caste;
  if (filters.sect) where.sect = filters.sect;
  if (filters.religion) where.religion = filters.religion;
  if (filters.maritalStatus) where.maritalStatus = filters.maritalStatus;
  if (filters.state) where.state = filters.state;
  if (filters.minAge !== undefined || filters.maxAge !== undefined) {
    where.age = {};
    if (filters.minAge !== undefined) where.age.gte = filters.minAge;
    if (filters.maxAge !== undefined) where.age.lte = filters.maxAge;
  }
  if (filters.excludeUserId) {
    where.id = { not: filters.excludeUserId };
  }

  // Get candidate count
  const candidateCount = await prisma.user.count({ where });

  if (candidateCount === 0) {
    return { results: [], candidateCount: 0 };
  }

  // Generate query embedding
  const queryEmbedding = await generateEmbedding(queryText);
  const embeddingStr = `[${queryEmbedding.join(",")}]`;

  // Build filter conditions for raw SQL
  const conditions: string[] = [];
  const params: any[] = [embeddingStr, topK];
  let paramIndex = 3;

  if (filters.gender) {
    const targetGender = filters.matchOppositeGender !== false
      ? getOppositeGender(filters.gender)
      : filters.gender;
    conditions.push(`u.gender = $${paramIndex++}`);
    params.push(targetGender);
  }
  if (filters.caste) {
    conditions.push(`u.caste = $${paramIndex++}`);
    params.push(filters.caste);
  }
  if (filters.sect) {
    conditions.push(`u.sect = $${paramIndex++}`);
    params.push(filters.sect);
  }
  if (filters.religion) {
    conditions.push(`u.religion = $${paramIndex++}`);
    params.push(filters.religion);
  }
  if (filters.maritalStatus) {
    conditions.push(`u.marital_status = $${paramIndex++}`);
    params.push(filters.maritalStatus);
  }
  // Multi-state support using IN clause
  if (filters.states && filters.states.length > 0) {
    const placeholders = filters.states.map(() => `$${paramIndex++}`).join(", ");
    conditions.push(`u.state IN (${placeholders})`);
    params.push(...filters.states);
  } else if (filters.state) {
    conditions.push(`u.state = $${paramIndex++}`);
    params.push(filters.state);
  }
  // Diet filter
  if (filters.diet) {
    conditions.push(`u.diet = $${paramIndex++}`);
    params.push(filters.diet);
  }
  // Height range filter
  if (filters.minHeight !== undefined) {
    conditions.push(`u.height >= $${paramIndex++}`);
    params.push(filters.minHeight);
  }
  if (filters.maxHeight !== undefined) {
    conditions.push(`u.height <= $${paramIndex++}`);
    params.push(filters.maxHeight);
  }
  if (filters.minAge !== undefined) {
    conditions.push(`u.age >= $${paramIndex++}`);
    params.push(filters.minAge);
  }
  if (filters.maxAge !== undefined) {
    conditions.push(`u.age <= $${paramIndex++}`);
    params.push(filters.maxAge);
  }
  if (filters.excludeUserId) {
    conditions.push(`u.id != $${paramIndex++}`);
    params.push(filters.excludeUserId);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  // Execute hybrid search with pgvector
  const rawResults: any[] = await prisma.$queryRawUnsafe(`
    SELECT 
      u.id,
      u.name,
      u.age,
      u.gender,
      u.marital_status as "maritalStatus",
      u.caste,
      u.sect,
      u.religion,
      u.state,
      u.city,
      u.education,
      u.occupation,
      u.income,
      u.about,
      u.partner_preference as "partnerPreference",
      u.height,
      u.diet,
      u.mother_tongue as "motherTongue",
      u.created_at as "createdAt",
      u.updated_at as "updatedAt",
      e.content,
      1 - (e.embedding <=> $1::vector) as similarity
    FROM users u
    INNER JOIN user_embeddings e ON u.id = e.user_id
    ${whereClause}
    ORDER BY e.embedding <=> $1::vector
    LIMIT $2
  `, ...params);

  // Convert to frontend format
  const results: SearchResult[] = rawResults.map(r => toFrontendFormat({
    ...r,
    similarity: r.similarity ? parseFloat(String(r.similarity)) : undefined
  }));

  return { results, candidateCount };
}

/**
 * Upsert user embedding
 */
export async function upsertUserEmbedding(userId: string, content: string): Promise<void> {
  const embedding = await generateEmbedding(content);
  const embeddingStr = `[${embedding.join(",")}]`;

  // Use raw query for vector insertion
  await prisma.$executeRawUnsafe(`
    INSERT INTO user_embeddings (id, user_id, content, embedding, created_at, updated_at)
    VALUES (gen_random_uuid(), $1, $2, $3::vector, NOW(), NOW())
    ON CONFLICT (user_id) 
    DO UPDATE SET 
      content = EXCLUDED.content,
      embedding = EXCLUDED.embedding,
      updated_at = NOW()
  `, userId, content, embeddingStr);
}
