/**
 * Sync embeddings for existing users who don't have embeddings
 * Run: pnpm embeddings:sync
 */
import { prisma } from "../lib/prisma.js";
import { buildUserText, generateEmbedding } from "../services/embeddings.js";

async function syncEmbeddings() {
  console.log("🚀 Starting embedding sync...");
  
  // Get users without embeddings
  const usersWithoutEmbeddings = await prisma.user.findMany({
    where: {
      embedding: null,
    },
  });
  
  console.log(`📊 Found ${usersWithoutEmbeddings.length} users without embeddings`);
  
  if (usersWithoutEmbeddings.length === 0) {
    console.log("✅ All users already have embeddings");
    await prisma.$disconnect();
    return;
  }
  
  let processed = 0;
  const batchSize = 20;
  
  for (let i = 0; i < usersWithoutEmbeddings.length; i += batchSize) {
    const batch = usersWithoutEmbeddings.slice(i, i + batchSize);
    
    for (const user of batch) {
      const content = buildUserText(user);
      
      try {
        const embedding = await generateEmbedding(content);
        const embeddingStr = `[${embedding.join(",")}]`;
        
        await prisma.$executeRawUnsafe(`
          INSERT INTO user_embeddings (id, user_id, content, embedding, created_at, updated_at)
          VALUES (gen_random_uuid(), $1, $2, $3::vector, NOW(), NOW())
          ON CONFLICT (user_id) 
          DO UPDATE SET 
            content = EXCLUDED.content,
            embedding = EXCLUDED.embedding,
            updated_at = NOW()
        `, user.id, content, embeddingStr);
        
        processed++;
      } catch (e) {
        console.error(`Failed to embed user ${user.id}:`, e);
      }
    }
    
    const progress = Math.round((processed / usersWithoutEmbeddings.length) * 100);
    console.log(`📈 Progress: ${processed}/${usersWithoutEmbeddings.length} (${progress}%)`);
    
    // Rate limiting
    if (i + batchSize < usersWithoutEmbeddings.length) {
      await new Promise(r => setTimeout(r, 500));
    }
  }
  
  console.log(`✅ Synced ${processed} embeddings`);
  await prisma.$disconnect();
}

syncEmbeddings().catch(console.error);
