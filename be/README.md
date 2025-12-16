# MatriAI TypeScript Backend

AI-powered matrimonial matching platform using **PostgreSQL + pgvector + Gemini + Prisma + Express**.

## Stack

| Component | Technology |
|-----------|------------|
| Runtime | Node.js 22 + TypeScript |
| Framework | Express.js |
| Database | PostgreSQL + pgvector (cloud) |
| ORM | Prisma |
| Embeddings | Google Gemini (text-embedding-004) - FREE |
| Validation | Zod |

## Project Structure

```
be-ts/
├── src/
│   ├── config/          # Configuration & environment
│   ├── lib/
│   │   └── prisma.ts    # Prisma client
│   ├── routes/          # Express route handlers
│   │   ├── users.ts     # User CRUD
│   │   ├── match.ts     # Matching endpoints
│   │   └── analytics.ts # Analytics & clusters
│   ├── services/        # Business logic
│   │   ├── embeddings.ts    # Gemini embeddings
│   │   ├── search.ts        # Hybrid search (pgvector)
│   │   ├── clustering.ts    # KMeans clustering
│   │   └── analytics.ts     # User behavior analytics
│   ├── scripts/
│   │   ├── seed-users.ts       # Generate 1500 random users
│   │   └── sync-embeddings.ts  # Sync embeddings
│   └── index.ts         # Express entry point
├── prisma/
│   └── schema.prisma    # Database schema
├── package.json
└── tsconfig.json
```

## Quick Start

### 1. Install dependencies

```bash
cd be-ts
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your values:
```env
DATABASE_URL="postgresql://user:password@host:5432/database?sslmode=require"
GEMINI_API_KEY="your_gemini_api_key"
PORT=8000
```

### 3. Setup database

```bash
# Generate Prisma client
pnpm db:generate

# Push schema to database (creates tables + pgvector)
pnpm db:push
```

### 4. Seed 1500 diverse users

```bash
pnpm db:seed
# Or specify count: pnpm db:seed 500
```

This creates diverse users with:
- **8 religions**: Hindu (45%), Muslim (20%), Christian (12%), Sikh (8%), Jain, Buddhist, Parsi, Jewish
- **60+ castes** across all religions
- **20 Indian states** with cities
- **30+ occupations** and **30+ education levels**
- **50/50 gender split**
- Varied marital statuses, ages (21-60), incomes

### 5. Start server

```bash
pnpm dev
```

Server runs at http://localhost:8000

## API Endpoints (Compatible with Frontend)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Health check |
| `/users` | GET | List users (paginated) |
| `/users` | POST | Create user |
| `/users/:id` | GET | Get user by ID |
| `/users/:id` | PUT | Update user |
| `/users/:id` | DELETE | Delete user |
| `/match` | GET | Hybrid search |
| `/match/personalized` | GET | Personalized matches |
| `/match/advanced` | GET | 3-stage pipeline |
| `/analytics/track` | POST | Track profile view |
| `/analytics/user/:id` | GET | Get user analytics |
| `/clusters/rebuild` | POST | Rebuild clusters |
| `/clusters/status` | GET | Cluster status |

## How Embeddings Work

1. **When you create a user** (`POST /users`), the system:
   - Saves user data to PostgreSQL
   - Builds a text representation: `"Age 28, Gender Male, Religion Hindu, Caste Brahmin, State Maharashtra, City Pune, Education B.Tech, About: Software engineer..."`
   - Sends text to Gemini API → gets 768-dimension embedding vector
   - Stores vector in `user_embeddings` table using pgvector

2. **When you search** (`GET /match?query=...`):
   - Converts your query to embedding
   - Uses pgvector's `<=>` cosine distance operator
   - Combines with SQL filters (age, gender, caste, etc.)
   - Returns ranked matches

3. **To re-embed all users**:
```bash
pnpm embeddings:sync
```

## Scripts

```bash
pnpm dev              # Start with hot reload
pnpm build            # Build TypeScript
pnpm start            # Run production build
pnpm db:generate      # Generate Prisma client
pnpm db:push          # Push schema to DB
pnpm db:migrate       # Run migrations
pnpm db:studio        # Open Prisma Studio
pnpm db:seed          # Seed 1500 users
pnpm embeddings:sync  # Sync embeddings
```

## Frontend Integration

The backend is fully compatible with the existing Next.js frontend. The frontend calls:

```typescript
// Search matches
fetch("http://localhost:8000/match?user_id=xxx&top_k=10")

// Track profile view
fetch("http://localhost:8000/analytics/track", {
  method: "POST",
  body: JSON.stringify({
    viewer_id: "xxx",
    viewed_profile_id: "yyy",
    time_spent_seconds: 30,
    interaction_type: "view"
  })
})
```

Make sure `API_BASE_URL` in frontend points to `http://localhost:8000`.
