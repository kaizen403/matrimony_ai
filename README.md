# MatriAI 💍

**AI-Powered Matrimonial Matching Platform**

A modern matchmaking platform that uses semantic search, vector embeddings, and behavioral learning to find compatible partners.

---

## 🤖 AI Workflow - How Intelligence Works

MatriAI uses **3 AI components** working together:

### 1. Vector Embeddings (Gemini AI)

When a user creates their profile, their text is converted to a mathematical representation:

```
┌────────────────────────────────────────────────────────────────┐
│  USER PROFILE TEXT                                              │
│  "I am a software engineer who values family. Looking for      │
│   someone educated, caring, and family-oriented."              │
└───────────────────────────┬────────────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────────────┐
│  GEMINI API (text-embedding-004)                                │
│  Converts text to 768-dimensional vector                        │
└───────────────────────────┬────────────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────────────┐
│  VECTOR: [0.023, -0.156, 0.892, 0.445, -0.331, ...]            │
│  Stored in pgvector database                                    │
└────────────────────────────────────────────────────────────────┘
```

**Why this matters:** Similar descriptions produce similar vectors, even if words are different!
- "want educated partner" ≈ "prefer qualified spouse" (vectors are close)
- "lookingfor engineer" ≈ "prefer technical person" (AI understands meaning)

### 2. Semantic Search (Vector Similarity)

When searching for matches, we find profiles with similar text meanings:

```
SELECT * FROM users u
JOIN user_embeddings e ON u.id = e.user_id
ORDER BY e.embedding <=> query_embedding  -- Cosine similarity
LIMIT 100
```

| User A Text | User B Text | Similarity |
|-------------|-------------|------------|
| "educated professional" | "MBA from IIT" | **0.89** (High!) |
| "educated professional" | "party lover" | **0.23** (Low) |

### 3. Behavioral Learning

The system learns from your swipes:

```
┌─────────────────────────────────────────────────────────────────┐
│  USER LIKES: Profile1, Profile2, Profile3, Profile4, Profile5  │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│  PATTERN DETECTION (/search-profile/:userId/learn)              │
│  ─────────────────────────────────────────────────────────────  │
│  • 4/5 liked Hindus → Boost Hindu profiles                      │
│  • 3/5 liked Engineers → Learn "engineer" preference            │
│  • Average age = 26 → Adjust range to 24-28                     │
│  • 3/5 from Karnataka → Prioritize Karnataka                    │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│  UPDATED SEARCH PROFILE                                         │
│  Next search will automatically prefer these patterns!          │
└─────────────────────────────────────────────────────────────────┘
```

### AI Files in Codebase

| File | AI Component | Description |
|------|--------------|-------------|
| `be/src/services/embeddings.ts` | Gemini API | Converts text → 768D vectors |
| `be/src/services/search.ts` | pgvector | Hybrid scalar + vector search |
| `be/src/services/clustering.ts` | K-Means | Groups 1500 similar users |
| `be/src/routes/search-profile.ts` | Learning | Analyzes likes → updates preferences |
| `be/src/services/match-score.ts` | Scoring | Calculates match % (religion, caste, age, state) |

### Match Percentage Calculation

```
Match % = weighted average of:
  ├── Religion match:  20%
  ├── Caste match:     15%
  ├── Age in range:    15%
  ├── State match:     10%
  └── Vector similarity: 20% (AI semantic match)
```

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              MatriAI Architecture                                │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│   ┌──────────────┐         ┌──────────────────┐         ┌──────────────────┐   │
│   │   Frontend   │◄───────►│   Backend API    │◄───────►│   PostgreSQL     │   │
│   │   (Next.js)  │  HTTP   │   (Express/TS)   │  Prisma │   + pgvector     │   │
│   │   Port 3000  │         │   Port 8000      │         │   Port 5432      │   │
│   └──────────────┘         └────────┬─────────┘         └──────────────────┘   │
│                                     │                                           │
│                                     │                                           │
│                            ┌────────▼─────────┐                                 │
│                            │   Gemini API     │                                 │
│                            │   (Embeddings)   │                                 │
│                            │text-embedding-004│                                 │
│                            └──────────────────┘                                 │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 🔍 Search Pattern - 3-Stage Pipeline

MatriAI uses a sophisticated 3-stage matching pipeline that combines filtering, semantic search, and behavioral learning.

### High-Level Flow

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           USER SEARCH REQUEST                                    │
│            "Looking for a well-educated, family-oriented partner"               │
└───────────────────────────────────┬─────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                    STAGE 1: SCALAR FILTERING                                     │
│   ══════════════════════════════════════════════════════════                    │
│                                                                                  │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │                         PostgreSQL Query                                  │   │
│   │                                                                           │   │
│   │   SELECT * FROM users                                                     │   │
│   │   WHERE gender = 'Female'          -- Opposite gender matching           │   │
│   │     AND age BETWEEN 22 AND 32      -- Age range filter                   │   │
│   │     AND caste = 'Brahmin'          -- Optional: caste preference         │   │
│   │     AND state = 'Tamil Nadu'       -- Optional: location preference      │   │
│   │     AND marital_status = '...'     -- Optional: marital status           │   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│   Purpose: Reduce search space efficiently (100K users → ~5K candidates)        │
│   Speed: ~5-10ms                                                                │
└───────────────────────────────────┬─────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                    STAGE 2: VECTOR SIMILARITY (RAG)                              │
│   ══════════════════════════════════════════════════════════                    │
│                                                                                  │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │                                                                           │   │
│   │   ┌──────────────┐      ┌────────────────┐      ┌──────────────────┐    │   │
│   │   │ User Query   │─────►│  Gemini API    │─────►│ Query Embedding  │    │   │
│   │   │ "educated,   │      │ text-embedding │      │ [0.12, -0.45,    │    │   │
│   │   │  family..."  │      │     -004       │      │  0.78, ...]      │    │   │
│   │   └──────────────┘      └────────────────┘      └────────┬─────────┘    │   │
│   │                                                          │               │   │
│   │                                                          ▼               │   │
│   │   ┌──────────────────────────────────────────────────────────────────┐  │   │
│   │   │                    pgvector Similarity Search                     │  │   │
│   │   │                                                                   │  │   │
│   │   │   SELECT u.*, 1 - (e.embedding <=> query_vector) AS similarity   │  │   │
│   │   │   FROM users u                                                    │  │   │
│   │   │   JOIN user_embeddings e ON u.id = e.user_id                     │  │   │
│   │   │   ORDER BY e.embedding <=> query_vector                          │  │   │
│   │   │   LIMIT 30                                                        │  │   │
│   │   │                                                                   │  │   │
│   │   │   Uses cosine similarity (<=>): Higher = More semantically similar│  │   │
│   │   └──────────────────────────────────────────────────────────────────┘  │   │
│   │                                                                           │   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│   Purpose: Rank candidates by semantic compatibility with partner preferences   │
│   Speed: ~100-200ms                                                             │
└───────────────────────────────────┬─────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                    STAGE 3: BEHAVIOR FILTERING & PERSONALIZATION                 │
│   ══════════════════════════════════════════════════════════                    │
│                                                                                  │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │                                                                           │   │
│   │   ┌───────────────────────────────────────────────────────────────────┐ │   │
│   │   │                    Personalization Signals                         │ │   │
│   │   ├───────────────────────────────────────────────────────────────────┤ │   │
│   │   │  ✓ BOOST: Profiles similar to ones user liked/contacted before    │ │   │
│   │   │  ✗ DEMOTE: Profiles user already viewed/skipped                   │ │   │
│   │   │  ◐ DIVERSIFY: Avoid showing profiles from same cluster repeatedly │ │   │
│   │   └───────────────────────────────────────────────────────────────────┘ │   │
│   │                                                                           │   │
│   │   ┌───────────────────────────────────────────────────────────────────┐ │   │
│   │   │                    Scoring Formula                                 │ │   │
│   │   ├───────────────────────────────────────────────────────────────────┤ │   │
│   │   │                                                                    │ │   │
│   │   │   final_score = similarity_score                                   │ │   │
│   │   │                 + (like_boost * 0.2)                               │ │   │
│   │   │                 - (view_penalty * 0.1)                             │ │   │
│   │   │                 + (cluster_bonus * 0.1)                            │ │   │
│   │   │                                                                    │ │   │
│   │   └───────────────────────────────────────────────────────────────────┘ │   │
│   │                                                                           │   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│   Purpose: Personalize results based on user's interaction history              │
│   Speed: ~5-20ms                                                                │
└───────────────────────────────────┬─────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           FINAL RESULTS                                          │
│   ══════════════════════════════════════════════════════════                    │
│                                                                                  │
│   Returns top K profiles ranked by:                                              │
│   • Semantic compatibility (embeddings)                                          │
│   • Demographic fit (filters)                                                    │
│   • Behavioral relevance (past interactions)                                     │
│                                                                                  │
│   Response includes:                                                             │
│   • Profile details (age, caste, about, preferences)                            │
│   • Similarity score (0-1)                                                       │
│   • Personalization boost applied                                                │
│   • Stage timing breakdown                                                       │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 🧩 Clustering System

Before search, users are pre-clustered for efficient matching:

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                          K-Means User Clustering                                 │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│   Features Extracted:                                                            │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │  • Age (normalized)           → [0.28]                                   │   │
│   │  • Gender (binary)            → [0] or [1]                               │   │
│   │  • Marital Status (encoded)   → [0, 0.5, 0.75]                           │   │
│   │  • Religion (one-hot)         → [1,0,0,0,0,0] for Hindu                  │   │
│   │  • Caste (one-hot)            → [0,1,0,0,0,...] for Sheikh               │   │
│   │  • State (one-hot)            → [0,0,1,0,0,...] for Karnataka            │   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │                                                                          │   │
│   │          ●●●          ▲▲▲            ■■■           ◆◆◆                  │   │
│   │        ●    ●       ▲    ▲        ■     ■       ◆     ◆                │   │
│   │       ●  C1  ●     ▲  C2  ▲      ■  C3   ■     ◆  C4  ◆               │   │
│   │        ●    ●       ▲    ▲        ■     ■       ◆     ◆                │   │
│   │          ●●●          ▲▲▲            ■■■           ◆◆◆                  │   │
│   │                                                                          │   │
│   │   Cluster 1:         Cluster 2:       Cluster 3:      Cluster 4:        │   │
│   │   Young Hindu        Muslim Males     South Indian    Metro             │   │
│   │   Females            25-35            Professionals   Divorcees         │   │
│   │                                                                          │   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│   Benefits:                                                                      │
│   • Reduces search space (only search within relevant clusters)                 │
│   • Improves recommendation diversity                                           │
│   • Enables "similar to you" features                                           │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 📡 API Endpoints

### Match Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/match` | GET | Basic search with manual filters |
| `/match/personalized` | GET | Search driven by user's profile |
| `/match/advanced` | GET | Full 3-stage pipeline with clustering |

### User Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/users` | GET | List all users |
| `/users` | POST | Create new user |
| `/users/:id` | GET | Get user by ID |
| `/users/:id` | PUT | Update user |
| `/users/:id` | DELETE | Delete user |

### Analytics & Clustering

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/analytics/track` | POST | Track user events |
| `/analytics/user/:id` | GET | Get user analytics |
| `/clusters/status` | GET | Cluster system status |
| `/clusters/rebuild` | POST | Force rebuild clusters |
| `/health` | GET | Health check |

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL with pgvector extension
- Gemini API key

### 1. Setup Backend

```bash
cd be-ts

# Install dependencies
pnpm install

# Configure environment
cp .env.example .env
# Edit .env with your DATABASE_URL and GEMINI_API_KEY

# Generate Prisma client
pnpm db:generate

# Push schema to database
pnpm db:push

# Seed sample users (optional)
pnpm db:seed

# Sync embeddings
pnpm embeddings:sync

# Start server
pnpm dev
```

### 2. Setup Frontend

```bash
cd fe

# Install dependencies
pnpm install

# Start dev server
pnpm dev
```

### 3. Access

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8000
- **Health Check:** http://localhost:8000/health

---

## 🧪 Testing the Search

### Basic Search

```bash
# Find matches for a male, age 25-35
curl "http://localhost:8000/match?gender=Male&min_age=25&max_age=35&top_k=10"
```

### Semantic Search

```bash
# Search with natural language preference
curl "http://localhost:8000/match?gender=Male&query=educated%20professional%20family-oriented"
```

### Personalized Search

```bash
# Search based on a user's profile
curl "http://localhost:8000/match/personalized?user_id=YOUR_USER_ID&top_k=10"
```

### Advanced Pipeline

```bash
# Full 3-stage search with timing breakdown
curl "http://localhost:8000/match/advanced?user_id=YOUR_USER_ID&top_k=10"
```

---

## 🛠️ Tech Stack

| Component | Technology |
|-----------|------------|
| **Frontend** | Next.js 14, React, Tailwind CSS |
| **Backend** | Express.js, TypeScript |
| **Database** | PostgreSQL + pgvector |
| **ORM** | Prisma |
| **Embeddings** | Google Gemini (text-embedding-004) |
| **Clustering** | ml-kmeans |
| **Package Manager** | pnpm |

---

## 📂 Project Structure

```
matriAI/
├── fe/                      # Frontend (Next.js)
│   ├── app/                 # App router pages
│   ├── components/          # React components
│   └── lib/                 # Utilities
│
├── be-ts/                   # Backend (Express + TypeScript)
│   ├── src/
│   │   ├── config/          # Environment config
│   │   ├── lib/             # Prisma client
│   │   ├── routes/          # API routes
│   │   │   ├── match.ts     # Match endpoints
│   │   │   ├── users.ts     # User CRUD
│   │   │   └── analytics.ts # Analytics & clusters
│   │   ├── services/
│   │   │   ├── search.ts    # Hybrid search logic
│   │   │   ├── embeddings.ts# Gemini embeddings
│   │   │   ├── clustering.ts# K-Means clustering
│   │   │   └── analytics.ts # Behavior tracking
│   │   └── index.ts         # Server entry
│   └── prisma/
│       └── schema.prisma    # Database schema
│
├── docker-compose.yml       # Docker orchestration
├── start.sh                 # Dev startup script
└── README.md                # This file
```

---

## 📊 Response Example

```json
{
  "query": "educated professional family-oriented",
  "filters": {
    "Gender": "Female",
    "Age": { "$gte": 25, "$lte": 35 }
  },
  "candidates": 1523,
  "took_ms": 156,
  "results": [
    {
      "_id": "abc123",
      "Age": 28,
      "Gender": "Female",
      "Caste": "Brahmin",
      "State": "Karnataka",
      "Education": "MBA",
      "About": "Software engineer with a passion for travel...",
      "Partner_Preference": "Looking for someone ambitious yet grounded...",
      "similarity": 0.89
    }
  ]
}
```

---

## 📄 License

MIT License - See LICENSE file for details.

---

<p align="center">
  Made with ❤️ for finding meaningful connections
</p>
