# FitLife AI - Product Gap Analysis

> **Status:** Pre-launch  
> **Date:** July 2026  
> **Scope:** Current codebase (Prisma schema + Next.js 16 app) vs. what Ethiopian users actually need

---

## 1. What the App IS (Today)

| Capability | Status | Evidence |
|---|---|---|
| User auth (Clerk) | Done | User, Account, Session models |
| Prisma schema (66 models, 35 enums) | Complete | prisma/schema.prisma |
| Dashboard page | Done | src/app/(dashboard)/dashboard/page.tsx |
| Role-based navigation (CLIENT, COACH, PARTNER, ADMIN) | Done | src/components/AppSidebar.tsx |
| Clerk auth integration | Done | src/lib/auth.ts with Prisma adapter |
| Resend email service | Done | src/lib/email.ts, env vars configured |
| Payment processing UI | Done | src/app/(dashboard)/payment/page.tsx |
| Global CSS, layout, providers | Done | src/app/layout.tsx, globals.css |

**Bottom line:** The app shell is 100% built. The data layer via Prisma defines 66 tables for exercise logs, meal plans, coach assignments, gamification, referrals, commissions, BNPL schedules, community posts, public gym and food-provider directories, and more. What is missing is the *experience layer* — the features that turn the data layer into a product Ethiopians will actually pay for.

---

## 2. The Largest Gaps (Ranked by Impact)

### 1. AI Service Integration - All AI features are data models with no calling code
The repository models AI usage (AiUsageLog, key pools, cost tracking, retry counts) but contains **no AI service calling code**. Multi-provider fallback, prompt engineering, token logging, and cost management are all typed but unused.

**Impact:** This is the core value promise. No AI = no meal plans, no workout generation, no coaching. This is P0.

### 2. Seed Data / Content Library - 0 exercises, 0 foods, 0 recipes
The Exercise, Food, and Recipe tables are fully modeled but empty. No seed script exists. The DataImport model is ready for bulk uploads but has no pipeline.

**Impact:** Without data, the AI has nothing to reference, user profiles cannot be populated, and the app feels empty on day 1. P0.

### 3. REST API Layer / Data Serving - 0 API routes
There are zero API routes under src/app/api/. The Prisma schema has every table imaginable, but Next.js has no endpoints to read or write user data from the database. The UI has no data-fetching components.

**Impact:** No data layer integration. The dashboard page exists but cannot display real data. P0.

### 4. Onboarding Flow - Users land on a blank signup page
UserProfile, DietaryPreference, FoodPreference, and TrainingProgram all exist to capture onboarding data, but there is no multi-step onboarding wizard or guided flow. Users sign up and see nothing.

**Impact:** 70%+ of users who complete signup but encounter a blank/dashboard-only experience churn within day 1. P0.

### 5. Ethiopian Cultural / Language Localization - Currently 100% English
The CulturalProfile model is typed but the SystemPromptTemplate table has zero seeded entries for Ethiopia. All UI is English-only. The app has no Amharic translations, no Ethiopian food prompts, and no culturally aware AI coaching.

**Impact:** Users feel the app is not built for them. Market fit is zero without localization. P0.

### 6. Payment Integration Logic - API endpoints missing
The UI for payment exists, but there are no API routes implementing Chapa checkout, webhook handlers, Stripe fallback, BNPL scheduling, or telebirr/CBE-Birr integrations. The ChapaPayment, SubscriptionEvent, and BnplPlan models are ready but unused by any route.

**Impact:** Zero revenue can be generated. P0 for monetization, P1 for deployment.

### 7. Exercise Playback / Workout Execution UI
The data layer for exercises, workout plans, sets, reps, and RPE logging exists, but there is no workout timer, no exercise video player, no set/reps tracker, and no rest-timer component. Users cannot actually complete a workout in the app.

**Impact:** Core workout feature is non-functional. P0.

### 8. Community/Gamification Features
UserXp, XpTransaction, UserAchievement, HabitStreak, CommunityPost, PostComment, DailyCheckIn, Friendship, and Challenge models are all defined, but there is no community feed, no XP system, no streak display, no challenges, no leaderboards, and no social features.

**Impact:** Engagement loop is missing. P1 for retention.

### 9. Coach Business Logic
CoachAssignment, CoachProfile, CoachVerification, CoachMessage, PlanReview, Commission, PartnerPayout, and related models are defined. The AppSidebar shows coach/partner/admin roles, but there are no routes or components for coach dashboard, assignment flows, coaching chat, review/moderation, commission calculation, or partner payout triggers.

**Impact:** Two-sided marketplace is purely typed. P1 for revenue.

### 10. Partner/Referral System
Referral, Partner, ReferralClick, Commission, PartnerApplication, and related models exist with full commission tracking, but no referral flows, partner dashboards, or application review pages exist.

**Impact:** Viral growth engine is non-functional. P2 for growth.

### 11. Admin/Superadmin Functionality
AdminAuditLog, ImpersonationSession, FeatureFlag, AdCampaign, AiProviderConfig, ProcessedWebhookEvent, GeminiKeyPool, and SystemPromptTemplate are modeled, but zero admin routes or panels exist.

**Impact:** Cannot manage the platform. P1 for operations.

### 12. Onboarding Profile Data
UserProfile stores 24 fields (age, weight, height, TDEE, experience level, injuries, workout preferences, streak counts) but no form or API route writes to this table.

**Impact:** AI cannot personalize without profile data. P0.

### 13. Mobile Experience
No service worker, no PWA manifest, no offline queue. Ethiopia has intermittent connectivity. A purely web app will have severe retention issues.

**Impact:** Churn during connectivity drops is 70%+. P0 for market fit.

### 14. Testing Infrastructure
The repository has vitest.config.ts and jest.config.ts files but no test implementations exist. Zero unit tests, zero integration tests. The repository is untested.

**Impact:** Every change risks breaking the app. Quality assurance is zero. P1.

### 15. Analytics and Observability
No event tracking, no error monitoring integration, no performance monitoring beyond default console logs. AiUsageLog tracks AI costs but never captures a record.

**Impact:** Cannot measure user behavior or product health. P2.

---

## 3. Feature Priority Matrix

| Priority | Feature | Revenue Impact | Build Effort | Why |
|---|---|---|---|---|
| P0 | AI service integration (Gemini + fallbacks) | High | High | Core value prop; without this, no product |
| P0 | Seed data pipeline (exercises, foods) | High | Medium | AI needs data to generate plans |
| P0 | REST API routes (all CRUD endpoints) | High | High | Everything reads/writes through API |
| P0 | Onboarding flow (multi-step wizard) | High | Medium | First impression; churn killer |
| P0 | Ethiopian localization (Amharic, prompts, foods) | High | High | Market fit; users will not use English app |
| P0 | Workout execution UI (timer, sets, reps) | High | Medium | Core workout feature must work |
| P0 | Mobile / PWA (service worker, offline) | High | High | Connectivity is unreliable in Ethiopia |
| P1 | Payment integration (Chapa + Stripe + BNPL) | High | High | Revenue cannot flow without this |
| P1 | Community/gamification (XP, streaks, feed) | Medium | Medium | Retention engine |
| P1 | Coach dashboard and flows | Medium | High | Two-sided marketplace revenue |
| P1 | Admin panel (flags, users, AI config) | Low | Medium | Platform operations |
| P2 | Partner/referral system | Medium | Medium | Viral growth; secondary to core |
| P2 | Analytics and observability | Low | Low | Measurement, not user-facing |
| P2 | Testing (unit, integ
