import { GoogleGenerativeAI } from "@google/generative-ai";
import { config } from "../config/index.js";

// Initialize Gemini client
const genAI = new GoogleGenerativeAI(config.gemini.apiKey);

/**
 * Generate embedding for text using Gemini
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const model = genAI.getGenerativeModel({ model: config.gemini.embeddingModel });
  const result = await model.embedContent(text);
  return result.embedding.values;
}

/**
 * Generate embeddings for multiple texts (batch)
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const model = genAI.getGenerativeModel({ model: config.gemini.embeddingModel });
  const embeddings: number[][] = [];
  
  const batchSize = 50;
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    
    const results = await Promise.all(
      batch.map(async (text) => {
        const result = await model.embedContent(text);
        return result.embedding.values;
      })
    );
    
    embeddings.push(...results);
    
    // Rate limiting delay
    if (i + batchSize < texts.length) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  
  return embeddings;
}

/**
 * Build text representation for embedding from user data
 */
export function buildUserText(user: {
  age?: number | null;
  gender?: string | null;
  maritalStatus?: string | null;
  caste?: string | null;
  sect?: string | null;
  religion?: string | null;
  state?: string | null;
  city?: string | null;
  education?: string | null;
  occupation?: string | null;
  about?: string | null;
  partnerPreference?: string | null;
}): string {
  const parts: string[] = [];
  
  if (user.age) parts.push(`Age ${user.age}`);
  if (user.gender) parts.push(`Gender ${user.gender}`);
  if (user.maritalStatus) parts.push(`Marital Status ${user.maritalStatus}`);
  if (user.religion) parts.push(`Religion ${user.religion}`);
  if (user.caste) parts.push(`Caste ${user.caste}`);
  if (user.sect) parts.push(`Sect ${user.sect}`);
  if (user.state) parts.push(`State ${user.state}`);
  if (user.city) parts.push(`City ${user.city}`);
  if (user.education) parts.push(`Education ${user.education}`);
  if (user.occupation) parts.push(`Occupation ${user.occupation}`);
  if (user.about) parts.push(`About: ${user.about}`);
  if (user.partnerPreference) parts.push(`Seeks: ${user.partnerPreference}`);
  
  return parts.join(", ");
}
