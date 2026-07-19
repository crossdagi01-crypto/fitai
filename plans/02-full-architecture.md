# FitLife AI — Full Architecture

> **Date:** July 2026  
> **Version:** 1.0  
> **Status:** Production scaffold → MVP path

---

## 1. System Overview

```
┌──────────────────────────────────────────────────────────┐
│                      CLIENT LAYER                          │
│  ┌──────────┐  ┌──────────┐  ┌────────────────────────┐  │
│  │  Web App  │  │  PWA     │  │  Telegram Bot / WA     │  │
│  │ Next.js   │  │ Service  │  │  (Push Notifications)  │  │
│  │ SSR/CSR   │  │ Worker   │  └────────────────────────┘  │
│  └──────────┘  └──────────┘                                │
└──────────────────┬────────────────────────────────────────┘
                   │ HTTPS
┌──────────────────▼────────────────────────────────────────┐
│                    API LAYER                                │
│  ┌───────────────────────────────────────────────────────┐│
│  │          Next.js 16 (App Router)                        ││
│  │  ┌──────────┐  ┌──────────┐  ┌────────────────────┐  ││
│  │  │ Auth API  │  │ AI API   │  │ Payment API        │  ││
│  │  │ (Clerk)  │  │ (Gemini) │  │ (Chapa/Stripe)     │  ││
│  │  └──────────┘  └──────────┘  └────────────────────┘  ││
│  │  ┌──────────┐  ┌──────────┐  ┌────────────────────┐  ││
│  │  │ Data API │  │ Coach    │  │ Community API      │  ││
│  │  │(Prisma) │  │ API      │  │                    │  ││
│  │  └──────────┘  └──────────┘  └────────────────────┘  ││
│  └───────────────────────────────────────────────────────┘│
└──────────────────┬────────────────────────────────────────┘
                   │
┌──────────────────▼────────────────────────────────────────┐
│                   DATA LAYER                                │
│  ┌───────────────────────────────────────────────────────┐│
│  │  PostgreSQL (Supabase)                                  ││
│  │  - 66 Tables: User, MealPlan, TrainingProgram...        ││
│  │  - 35 Enums: UserRole, SubscriptionPlan...              ││
│  └───────────────────────────────────────────────────────┘│
│  ┌───────────────────────────────────────────────────────┐│
│  │  Object Storage                                         ││
│  │  - Supabase Storage / Cloudflare R2                     ││
│  └───────────────────────────────────────────────────────┘│
└───────────────────────────────────────────────────────────┘
```

---

## 2. Tech Stack

### Frontend
| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js | 16.2.6 |
| Runtime | React | 19.2 |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS | 4.x |
| Auth | Clerk | Latest |
| State | React Context | Built-in |
| Offline | Service Worker + Cache API | Native |
| Maps | Mapbox GL JS / Google Maps | TBD |

### Backend
| Layer | Technology | Version |
|---|---|---|
| ORM | Prisma | 6.x |
| Database | PostgreSQL (Supabase) | 17.6 |
| Auth | Clerk + Prisma Adapter | — |
| Background Jobs | Inngest | v4.5 |
| Email | Resend | SDK |
| AI | Google Gemini API | 2.0 Flash |
| Payments | Chapa (ETB) + Stripe (USD) | — |
| File Storage | Supabase Storage / R2 | — |

### Infrastructure
| Service | Plan | Est. Monthly Cost |
|---|---|---|
| Hosting | Vercel Hobby → Pro | $0 → $20 |
| Database | Supabase Free → Pro | $0 → $25 |
| Auth | Clerk Free → Scale | $0 → $100+ |
| AI | Gemini Free Tier → Paid | $0 → ~$50 |
| Storage | Supabase/R2 Free | $0 → ~$5 |
| Email | Resend Free → Basic | $0 → $15 |
| Jobs | Inngest Free → Pro | $0 → $24 |
| Monitoring | Sentry Free → Team | $0 → $26 |

**Total at scale (10K MAU): ~$124–290/mo**

---

## 3. Directory Structure Reference

```
src/
├── app/
│   ├── (auth)/                   # Clerk-protected routes
│   │   ├── sign-in/[[...sign-in]]/page.tsx
│   │   └── sign-up/[[...sign-up]]/page.tsx
│   ├── (dashboard)/              # Private app
│   │   ├── dashboard/page.tsx
│   │   ├── profile/page.tsx
│   │   ├── workout/[id]/page.tsx
│   │   ├── meal-plan/page.tsx
│   │   ├── coach/page.tsx
│   │   ├── settings/page.tsx
│   │   └── layout.tsx
│   ├── api/                      # Next.js API routes
│   │   ├── ai/
│   │   │   ├── meal/route.ts
│   │   │   └── workout/route.ts
│   │   ├── payment/chapa/route.ts
│   │   ├── webhook/chapa/route.ts
│   │   └── coach/message/route.ts
│   ├── layout.tsx
│   └── page.tsx                  # Landing
├── components/
│   ├── ui/                       # ShadCN-style base components
│   ├── onboarding/               # Multi-step wizard
│   ├── workout/                  # Player, exercise cards
│   ├── meal/                     # Plan viewer, food log
│   ├── coach/                    # Chat, profile cards
│   └── community/                # Post feed, comments
├── lib/
│   ├── db.ts                     # PrismaClient singleton
│   ├── auth.ts                   # Clerk + Prisma
│   ├── ai.ts                     # Gemini integration
│   ├── email.ts                  # Resend sender
│   └── i18n.ts                   # Amharic + English
├── inngest/
│   └── functions/                # Cron + event jobs
└── types/
    └── index.ts
prisma/
└── schema.prisma                 # 66 models, 35 enums
```

---

## 4. Data Flow: Key Endpoints

### 4a. AI Meal Plan Generation Trigger
```
User completes onboarding
  → POST /api/ai/meal
    → Inngest trigger (or inline for small payloads)
      → Build system prompt with:
        - UserProfile (TDEE, goal, dietary)
        - CulturalProfile (Ethiopia)
        - Exercise/Food seed data
      → Call Gemini API (gemini-2.0-flash)
      → Parse JSON response → Prisma create MealPlan + Meals
      → Return plan to client
```

### 4b. Payment Flow (Chapa)
```
User selects plan
  → POST /api/payment/chapa/initiate
    → Create ChapaPayment record (status: pending)
    → Return Chapa checkout URL
  → User pays on Chapa
  → Chapa webhook → POST /api/webhook/chapa
    → Verify signature → Update payment → Unlock features
```

### 4c. Coach Assignment
```
Admin or user triggers assignment
  → Create CoachAssignment record
  → Send Telegram notification to coach
  → Coach sends welcome message → CoachMessage created
```

---

## 5. AI Routing Engine

```
Request comes in (meal plan, workout, chat)
  │
  ▼
Check UserAiPreference (primaryProvider, fallbackChain)
  │
  ▼
GeminiKeyPool health check → select highest-health key slot
  │
  ▼
Build custom prompt:
  - SystemPromptTemplate (category-based)
  - CulturalProfile (Ethiopia)
  - User dietary/equipment preferences
  - Safety rules (allergies, extreme deficits)
  │
  ▼
Call primary provider (Gemini free tier first)
  │
  ├── Success → Parse → Save → Log AiUsageLog → Return
  │
  └── Error → Try next in fallbackChain
              │
              ├── Success → Same as above
              └── All fail → Queue retry (Inngest) → Notify user
```

---

## 6. Free + Low-Cost Tool Stack

| Need | Primary | Free Tier Limit |
|---|---|---|
| Database | Supabase | 500MB, 2GB transfer |
| Auth | Clerk | 10,000 MAU |
| Storage | Supabase / Cloudflare R2 | 5GB / 10GB |
| AI | Gemini API | Free tier: 15 RPM, 1,500/day |
| Email | Resend | 3,000 emails/mo, 100/day |
| Background Jobs | Inngest | 10,000 invocations/mo |
| CDN | Cloudflare | Unlimited |
| CI/CD | GitHub Actions | 2,000 min/mo |
| Monitoring | Sentry | 5,000 errors/mo |
| Maps | Mapbox | 50K loads/mo |

**Lifelong free at < 1,000 users. ~$124/mo at 1K–10K users.**

---

## 7. Scalability Path

### Database
- Phase 1: Supabase single instance
- Phase 2: Read replicas for dashboard queries
- Phase 3: Partition high-write tables (AiUsageLog, XpTransaction), PgBouncer pooling

### AI
- Phase 1: Direct API calls
- Phase 2: Result caching (Redis/Upstash) for same-user identical requests
- Phase 3: Batch generation jobs + custom fine-tuned Ethiopian nutrition model

### Caching
- Hot (<5 min): User profile, current plan
- Medium (1 hr): Exercise library, food DB
- Long (1 day): Community posts, 
