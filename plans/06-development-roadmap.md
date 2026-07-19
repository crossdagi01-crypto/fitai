# Development Roadmap — FitLife AI

> **Purpose:** Phase-by-phase development plan with priorities, moat-building features, monetization architecture, and what makes FitLife AI hard to copy. This is the execution master plan.

---

## 1. Strategic Principles

### 1.1 Build Moats, Not Features

A **moat** is something competitors cannot easily copy. FitLife AI's moats:

| Moat | Why It's Hard to Copy | How to Build It |
|---|---|---|
| **Ethiopian food database** | 200+ authentic recipes with Amharic translations, nutrition data, cultural context | Community contributions + AI curation + time |
| **Local payment integration** | Chapa partnership, bank relationships, regulatory compliance | Partnership agreements + compliance work |
| **Coach network** | Trusted local coaches with ratings, client relationships | Network effects — coaches bring coaches |
| **Community** | Telegram/WhatsApp groups with 50K+ members | First-mover + consistent engagement |
| **Cultural AI prompts** | Fine-tuned for Ethiopian context, language, cuisine | Prompt engineering + local data + iteration |
| **User data** | Years of Ethiopian user behavior, preferences, outcomes | Data accumulation over time |

### 1.2 The "Can't Be Rebuilt" Stack

```
What developers CAN rebuild:
├── UI components
├── Basic AI integration
├── Standard auth
├── Generic payment flow
└── Common features

What developers CANNOT quickly rebuild:
├── Ethiopian recipe database (200+ recipes with nutrition data)
├── Amharic fitness content
├── Local coach network
├── Chapa integration + compliance
├── Community of 50K+ Ethiopian fitness users
├── AI prompts tuned for Ethiopian context
└── Cultural trust and brand recognition
```

**Rule:** Every sprint should build at least one moat feature.

---

## 2. Phase Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│  PHASE 0: STABILIZE (Weeks 1-4)    — Fix what's broken            │
│  PHASE 1: LOVE (Weeks 5-12)        — Make users love it           │
│  PHASE 2: MONETIZE (Weeks 13-24)   — Build revenue engines        │
│  PHASE 3: SCALE (Weeks 25-40)      — Scale infrastructure         │
│  PHASE 4: EXPAND (Weeks 41-52)     — Prepare for global           │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 3. Phase 0: Stabilize (Weeks 1-4)

> **Goal:** Fix critical bugs, close security holes, stabilize CI/CD, make the app production-ready.

### Sprint 0.1: Security Fixes (Week 1)

| Task | Priority | Estimated | Files |
|---|---|---|---|
| Remove committed payment secret | CRITICAL | 4h | `scripts/fetch-banks.ts`, `scripts/test-chapa-api.ts` |
| Rotate exposed Chapa secret | CRITICAL | 2h | Chapa dashboard |
| Fix payment fail-open mode | CRITICAL | 4h | `src/lib/chapa/client.ts` |
| Fix Fitbit webhook security | HIGH | 3h | `src/app/api/health/fitbit/webhook/route.ts` |
| Fix account deletion completeness | HIGH | 4h | `src/app/api/user/delete-account/route.ts` |
| Fix social auto-publish consent | HIGH | 3h | `src/app/api/social/route.ts` |
| Add secret scanning to CI | HIGH | 2h | `.github/workflows/ci.yml` |

**Total: ~22 hours**

### Sprint 0.2: CI/CD & Testing (Week 2)

| Task | Priority | Estimated | Files |
|---|---|---|---|
| Fix CI blocking on failures | CRITICAL | 2h | `.github/workflows/ci.yml` |
| Fix E2E test port mismatch | HIGH | 1h | `e2e/smoke.spec.ts` |
| Add Vitest tests for critical API routes | HIGH | 8h | `src/__tests__/` |
| Fix NextAuth import error | HIGH | 2h | `src/app/api/auth/[...nextauth]/route.ts` |
| Fix health check Edge runtime | HIGH | 2h | `src/app/api/health/route.ts` |
| Add deploy script migration step | MEDIUM | 2h | `deploy.sh` |

**Total: ~17 hours**

### Sprint 0.3: Code Quality (Week 3)

| Task | Priority | Estimated | Files |
|---|---|---|---|
| Fix partner payout race condition | HIGH | 4h | `src/app/api/partner/payout/route.ts` |
| Add pagination to unbounded queries | MEDIUM | 6h | Coach list, social, GDPR export |
| Fix database outage fallbacks | MEDIUM | 4h | `src/lib/auth.ts`, dashboard overview |
| Fix money fields (Float → cents) | MEDIUM | 4h | `prisma/schema.prisma` |
| Add CSRF protection | MEDIUM | 4h | New middleware |
| Fix stale README | LOW | 1h | `README.md` |

**Total: ~23 hours**

### Sprint 0.4: Infrastructure (Week 4)

| Task | Priority | Estimated | Files |
|---|---|---|
| Migrate deploy to Bun consistency | MEDIUM | 3h | `deploy.sh` |
| Add post-deploy smoke test | MEDIUM | 3h | Deploy script |
| Add rollback script | MEDIUM | 2h | `scripts/` |
| Configure proper environment variables | HIGH | 3h | `.env.example`, deployment config |
| Add Sentry PII scrubbing policy | MEDIUM | 2h | `src/instrumentation.ts` |
| Set up monitoring dashboards | MEDIUM | 4h | Admin panel + UptimeRobot |

**Total: ~17 hours**

### Phase 0 Deliverable
- All critical security issues fixed
- CI blocks on failures
- App passes basic smoke tests
- Deploy script works end-to-end

---

## 4. Phase 1: Love (Weeks 5-12)

> **Goal:** Make users fall in love with FitLife AI. Focus on UX, localization, and features that create emotional connection.

### Sprint 1.1: Amharic Language Support (Weeks 5-6)

| Task | Priority | Estimated |
|---|---|---|
| Set up i18n framework (next-intl) | HIGH | 8h |
| Translate core UI (100+ strings) | HIGH | 16h |
| Translate onboarding flow | HIGH | 8h |
| Translate meal plans (50+ meals) | HIGH | 12h |
| Translate exercise names | MEDIUM | 8h |
| Add language switcher in settings | HIGH | 4h |
| RTL/LTR support assessment | LOW | 2h |

**Total: ~58 hours**

**Moat built:** Language localization — competitors need to do the same work

### Sprint 1.2: Offline Mode (Weeks 7-8)

| Task | Priority | Estimated |
|---|---|---|
| Set up next-pwa | HIGH | 6h |
| Cache meal plans locally | HIGH | 8h |
| Cache workout data locally | HIGH | 6h |
| Offline food logging (sync later) | MEDIUM | 10h |
| Offline progress tracking | MEDIUM | 6h |
| Conflict resolution for sync | MEDIUM | 8h |

**Total: ~44 hours**

**Moat built:** Offline-first in low-connectivity market — global apps won't prioritize this

### Sprint 1.3: SMS Notifications (Weeks 9-10)

| Task | Priority | Estimated |
|---|---|---|
| Integrate Telebirr SMS API | HIGH | 8h |
| SMS onboarding reminders | HIGH | 6h |
| SMS workout reminders | HIGH | 6h |
| SMS payment confirmations | HIGH | 4h |
| SMS streak alerts | MEDIUM | 4h |
| WhatsApp Business API integration | MEDIUM | 12h |

**Total: ~40 hours**

**Moat built:** SMS-first notifications in market where app notifications don't work

### Sprint 1.4: Enhanced UX (Weeks 11-12)

| Task | Priority | Estimated |
|---|---|---|
| Improved onboarding flow | HIGH | 8h |
| Better loading states + skeletons | MEDIUM | 6h |
| Error boundaries + user-friendly errors | MEDIUM | 4h |
| Onboarding tutorial / tooltips | MEDIUM | 8h |
| Dark mode (already built, polish) | LOW | 4h |
| Improved mobile navigation | MEDIUM | 6h |
| App install prompt (PWA) | MEDIUM | 4h |

**Total: ~40 hours**

### Phase 1 Deliverable
- Full Amharic language support
- Offline mode for unstable internet
- SMS + WhatsApp notifications
- Users report: "This app gets me"

---

## 5. Phase 2: Monetize (Weeks 13-24)

> **Goal:** Build revenue engines that scale. Focus on features users will pay for.

### Sprint 2.1: Pricing & Payments (Weeks 13-14)

| Task | Priority | Estimated |
|---|---|---|
| Refine pricing tiers (6 tiers) | HIGH | 4h |
| Implement annual billing (17% discount) | HIGH | 8h |
| Family plan (multi-member) | HIGH | 12h |
| BNPL (Buy Now Pay Later) integration | MEDIUM | 16h |
| Payment retry logic | MEDIUM | 6h |
| Invoice/receipt generation | MEDIUM | 8h |

**Total: ~54 hours**

### Sprint 2.2: AI Food Scanner (Weeks 15-18)

| Task | Priority | Estimated |
|---|---|---|
| Camera integration + photo capture | HIGH | 8h |
| Food recognition AI (Vision API) | HIGH | 16h |
| Ethiopian food recognition training | HIGH | 20h |
| Macro estimation from photo | HIGH | 12h |
| Photo logging with AI analysis | HIGH | 10h |
| Barcode scanner (fallback) | MEDIUM | 8h |

**Total: ~74 hours**

**Moat built:** AI trained on Ethiopian food — takes months to replicate

### Sprint 2.3: Progress Photos + AI Analysis (Weeks 19-22)

| Task | Priority | Estimated |
|---|---|---|
| Progress photo upload + timeline | HIGH | 10h |
| AI body composition estimation | HIGH | 20h |
| Comparison view (side by side) | MEDIUM | 8h |
| Privacy controls (private/public) | HIGH | 6h |
| AI-generated progress insights | HIGH | 10h |
| Share to social (with consent) | MEDIUM | 8h |

**Total: ~62 hours**

**Moat built:** Body analysis AI trained on African body types — unique dataset

### Sprint 2.4: Meal Delivery Integration (Weeks 23-24)

| Task | Priority | Estimated |
|---|---|---|
| Restaurant/cafe listing in app | HIGH | 12h |
| Menu display with macros | HIGH | 10h |
| Order flow via Chapa | HIGH | 16h |
| Delivery tracking integration | MEDIUM | 12h |
| Commission tracking | HIGH | 8h |
| Partner restaurant onboarding | MEDIUM | 8h |

**Total: ~66 hours**

**Moat built:** Restaurant network + delivery relationships — local market knowledge

### Phase 2 Deliverable
- 6-tier pricing with annual/family options
- AI food scanner (unique selling point)
- Progress photo AI analysis
- Meal delivery integration (commission revenue)
- Monthly recurring revenue growing

---

## 6. Phase 3: Scale (Weeks 25-40)

> **Goal:** Scale infrastructure, add features that retain users, build data moat.

### Sprint 3.1: Community Features (Weeks 25-28)

| Task | Priority | Estimated |
|---|---|---|
| In-app community feed | HIGH | 16h |
| Groups (by city, goal, diet) | HIGH | 14h |
| Challenges with leaderboards | HIGH | 12h |
| Community recipes | MEDIUM | 10h |
| Social proof (transformations) | MEDIUM | 8h |
| Mentorship matching | LOW | 12h |

**Total: ~72 hours**

### Sprint 3.2: Wearable Integration (Weeks 29-32)

| Task | Priority | Estimated |
|---|---|---|
| Apple HealthKit (iOS) | HIGH | 16h |
| Google Fit (real API, not synthetic) | HIGH | 12h |
| Fitbit integration | MEDIUM | 10h |
| Garmin Connect integration | MEDIUM | 10h |
| Unified activity dashboard | HIGH | 10h |

**Total: ~58 hours**

### Sprint 3.3: Advanced AI Features (Weeks 33-36)

| Task | Priority | Estimated |
|---|---|---|
| Adaptive plan adjustment (auto-lighten if tired) | HIGH | 16h |
| AI nutrition coaching (conversational) | HIGH | 20h |
| Meal prep planning (batch cooking) | MEDIUM | 12h |
| AI-generated grocery lists | MEDIUM | 8h |
| Seasonal recipe recommendations | LOW | 8h |

**Total: ~64 hours**

### Sprint 3.4: Infrastructure Optimization (Weeks 37-40)

| Task | Priority | Estimated |
|---|---|---|
| Redis caching for AI responses | HIGH | 8h |
| CDN setup (Cloudflare) | HIGH | 6h |
| Image optimization pipeline | MEDIUM | 8h |
| Database read replica | MEDIUM | 8h |
| API rate limiting hardening | MEDIUM | 6h |
| Performance monitoring dashboard | MEDIUM | 10h |

**Total: ~46 hours**

### Phase 3 Deliverable
- Vibrant community (50K+ Telegram, 10K+ in-app)
- Real wearable sync
- AI that adapts to user behavior
- Infrastructure ready for 100K+ users

---

## 7. Phase 4: Expand (Weeks 41-52)

> **Goal:** Prepare for Kenya/Nigeria expansion. Build the framework that makes market entry fast.

### Sprint 4.1: Multi-Market Framework (Weeks 41-44)

| Task | Priority | Estimated |
|---|---|---|
| Payment provider abstraction layer | HIGH | 16h |
| M-Pesa integration | HIGH | 14h |
| Multi-currency support | HIGH | 10h |
| Country-specific onboarding flows | HIGH | 12h |
| Regional content management | MEDIUM | 10h |

**Total: ~62 hours**

### Sprint 4.2: Kenya Entry (Weeks 45-48)

| Task | Priority | Estimated |
|---|---|---|
| Swahili translation (core UI) | HIGH | 20h |
| Kenyan recipe database (150+) | HIGH | 24h |
| Kenyan coach recruitment | HIGH | 12h |
| Local marketing campaign | HIGH | 16h |
| M-Pesa payment testing | HIGH | 8h |

**Total: ~80 hours**

### Sprint 4.3: Analytics & Intelligence (Weeks 49-52)

| Task | Priority | Estimated |
|---|---|---|
| Advanced analytics dashboard | HIGH | 12h |
| Cohort analysis | MEDIUM | 8h |
| A/B testing framework | MEDIUM | 10h |
| Revenue analytics by market | HIGH | 8h |
| User behavior analytics | MEDIUM | 10h |
| Churn prediction model | LOW | 12h |

**Total: ~60 hours**

### Phase 4 Deliverable
- Multi-market payment framework
- First expansion market ready (Kenya)
- Analytics infrastructure for data-driven decisions

---

## 8. Monetization Architecture

### 8.1 Revenue Streams

```
REVENUE STREAMS
├── RECURRING (80% of revenue)
│   ├── Subscription plans (Basic → Elite)
│   ├── Family plans
│   ├── Annual subscriptions
│   └── Corporate wellness (B2B)
│
├── TRANSACTIONAL (15% of revenue)
│   ├── Coach session commissions (10-15%)
│   ├── Meal delivery commissions (5-10%)
│   ├── Gym booking commissions (3-5%)
│   └── Cafe booking commissions (3-5%)
│
└── ONE-TIME (5% of revenue)
    ├── Custom dietitian plans
    ├── Workout program packs
    ├── E-books
    └── Digital products
```

### 8.2 Revenue Projection

| Month | Users | Premium % | Avg Revenue | Monthly Revenue |
|---|---|---|---|---|
| Month 3 | 5,000 | 5% | 400 ETB | 100,000 ETB |
| Month 6 | 25,000 | 8% | 500 ETB | 1,000,000 ETB |
| Month 12 | 100,000 | 12% | 600 ETB | 7,200,000 ETB |
| Month 18 | 200,000 | 12% | 650 ETB | 15,600,000 ETB |
| Month 24 | 500,000 | 15% | 700 ETB | 52,500,000 ETB |

### 8.3 Unit Economics

| Metric | Target |
|---|---|
| **CAC (Customer Acquisition Cost)** | <100 ETB |
| **LTV (Lifetime Value)** | >2,000 ETB |
| **LTV/CAC ratio** | >20x |
| **Monthly churn** | <3% |
| **Gross margin** | >85% |
| **Payback period** | <2 months |

---

## 9. Team Structure

### 9.1 Recommended Team (by Phase)

| Phase | Team Size | Roles |
|---|---|---|
| **Phase 0-1** | 2-3 people | 1 Fullstack dev, 1 Designer/Content, 1 Part-time PM |
| **Phase 2** | 4-5 people | +1 AI/ML engineer, +1 Mobile dev |
| **Phase 3** | 6-8 people | +1 DevOps, +1 Community manager, +1 Content lead |
| **Phase 4** | 10-15 people | +Market-specific roles, +B2B sales |

### 9.2 Roles & Responsibilities

| Role | Phase 0-1 | Phase 2-3 | Phase 4 |
|---|---|---|---|
| **Fullstack Developer** | Core dev | Core dev | Tech lead |
| **AI/ML Engineer** | — | AI features | AI platform |
| **Mobile Developer** | — | PWA → Native | Native apps |
| **Designer** | UI/UX | Design system | Brand + design |
| **Content/Culture Lead** | Recipes, translations | Content strategy | Multi-market content |
| **Community Manager** | Telegram/WhatsApp | Community growth | Regional communities |
| **DevOps** | CI/CD | Infrastructure | Multi-region infra |
| **Partnerships Lead** | Gym/cafe | Coach network | Multi-market partners |
| **B2B Sales** | — | — | Corporate wellness |
| **PM/Founder** | Product strategy | Growth strategy | Expansion strategy |

---

## 10. Technology Debt & Refactoring Plan

### 10.1 Technical Debt Items

| Debt | Impact | Priority | When to Fix |
|---|---|---|---|
| **NextAuth dead code** | Build failure | CRITICAL | Phase 0 |
| **Stale README** | Developer confusion | LOW | Phase 0 |
| **Ad-hoc i18n** | Scaling pain | HIGH | Phase 1 |
| **No API versioning** | Breaking changes | MEDIUM | Phase 2 |
| **Money Float fields** | Financial bugs | HIGH | Phase 0 |
| **No error boundaries** | Poor UX | MEDIUM | Phase 1 |
| **No service worker** | Offline users | HIGH | Phase 1 |
| **Synthetic health data** | User trust | HIGH | Phase 1 |

### 10.2 Refactoring Principles

| Principle | Rule |
|---|---|
| **YAGNI** | Don't build features "just in case" |
| **DRY** | Extract shared logic into lib/ utilities |
| **TDD** | Write tests before features |
| **Frequent commits** | Small, focused commits |
| **Feature flags** | Deploy without releasing |

---

## 11. Code Quality Standards

### 11.1 What Every PR Must Pass

| Check | Tool | Blocking? |
|---|---|---|
| TypeScript type check | `bun run typecheck` | Yes |
| Lint | `bun run lint` (Oxlint) | Yes |
| Format | `bun run format` (Oxfmt) | Yes |
| Tests | `bun test` (Vitest) | Yes |
| Secret scan | `gitleaks` | Yes |
| Bundle size | `@next/bundle-analyzer` | Warn |
| E2E smoke | Playwright | Yes (main branch) |

### 11.2 Code Review Checklist

- [ ] Does it build?
- [ ] Does it pass tests?
- [ ] Is it accessible (keyboard nav, screen reader)?
- [ ] Does it handle errors gracefully?
- [ ] Is it responsive (mobile-first)?
- [ ] Does it have loading states?
- [ ] Is it internationalized (i18n keys)?
- [ ] Is it rate-limited if it's an API route?
- [ ] Does it validate input (Zod)?
- [ ] Is there a migration if it touches the schema?

---

## 12. Innovation Pipeline

These are features to explore AFTER the core roadmap is complete:

| Feature | Description | Potential Impact |
|---|---|---|
| **AI meal photo analysis** | Take a photo of any dish, get macros | VERY HIGH |
| **Voice coach (Amharic)** | AI voice workout instructions | HIGH |
| **AR exercise form correction** | Camera-based form feedback | HIGH |
| **Social workout (live)** | Workout with friends in real-time | MEDIUM |
| **GenAI recipe generation** | Create recipes from available ingredients | MEDIUM |
| **Mental health integration** | Stress tracking, meditation | HIGH |
| **Sleep optimization** | Sleep tracking + recommendations | MEDIUM |
| **Wearable AI coach** | Real-time coaching on smartwatch | HIGH |
| **3D body scanner** | Phone camera → 3D body model | MEDIUM |
| **Blockchain fitness NFTs** | Achievement badges as NFTs | LOW (gimmicky) |

---

## 13. Risk Register

| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| **Chapa API changes** | MEDIUM | HIGH | Abstraction layer, monitor changelog |
| **AI cost increases** | HIGH | MEDIUM | Cache responses, use free models |
| **Key developer leaves** | MEDIUM | HIGH | Documentation, pair programming |
| **Market competition** | MEDIUM | HIGH | Speed + community moat |
| **Regulatory changes** | LOW | HIGH | Legal counsel, compliance monitoring |
| **Infrastructure costs** | LOW | MEDIUM | Optimize before scaling |
| **Currency devaluation (ETB)** | MEDIUM | MEDIUM | USD pricing for diaspora |

---

## 14. Success Criteria by Phase

| Phase | Success = |
|---|---|
| **Phase 0** | CI blocks on failures, zero critical security issues, deploy script works |
| **Phase 1** | 1,000 users, Amharic complete, NPS >40 |
| **Phase 2** | 10,000 users, 10% premium conversion, 500K ETB/mo revenue |
| **Phase 3** | 50,000 users, 50K Telegram members, 5M ETB/mo revenue |
| **Phase 4** | 100,000 users, Kenya launched, 15M ETB/mo revenue |

---

*All plans in this folder work together. Start with `01-product-gap-analysis.md` for the "why", then `06-development-roadmap.md` for the "what/when", and reference the others for detail.*
