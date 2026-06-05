# FitLife AI - Secrets & Environment Variables

This document contains all the environment variables and secrets required to run the FitLife AI application.
**Important**: Do not commit this file to public version control as it contains sensitive keys.

## Database

```env
DATABASE_URL="postgresql://postgres.cbuyabhvqzhzeqyyztrm:Dada1431%40tsi@aws-0-eu-west-1.pooler.supabase.com:6543/postgres?sslmode=require&pgbouncer=true&connection_limit=10"
```

## NextAuth v5 Configuration

```env
AUTH_SECRET="your-super-secret-key-min-32-chars"
NEXTAUTH_URL="http://192.168.100.6:3000"
AUTH_URL="http://192.168.100.6:3000/api/auth"
AUTH_TRUST_HOST=true
```

## Google OAuth (Authentication)

```env
AUTH_GOOGLE_ID="1074599747715-sud47sslkm7kuh9q8al4r1k4boi4mbdj.apps.googleusercontent.com"
AUTH_GOOGLE_SECRET="your-google-client-secret"
```

## GitHub OAuth (Optional)

```env
AUTH_GITHUB_ID="your-github-client-id"
AUTH_GITHUB_SECRET="your-github-client-secret"
```

## Stripe Payment Gateway (Alternative to Chapa)

```env
STRIPE_SECRET_KEY="sk_test_your_stripe_secret_key"
STRIPE_WEBHOOK_SECRET="whsec_your_stripe_webhook_secret"
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_your_stripe_publishable_key"
```

## Email Sending (Resend)

```env
RESEND_API_KEY="re_your_resend_api_key"
EMAIL_FROM="onboarding@resend.dev"
```

## Google Gemini AI (Multi-Key Pool)

```env
GEMINI_API_KEY_1="AIzaSyDAahT6ca7yY_bODKezkpYF-ZqxB7UnXXs"
GEMINI_API_KEY_2="AIzaSyBAW-O5m-LoXswwSVwZYwByb-jDCcpDQFU"
GEMINI_API_KEY_3="AIzaSyBOYBL3QXj_09stTC4FQcXDgYV4Asp59ew"
GEMINI_API_KEY_4="AIzaSyAGJMi-J7pkiDZ4MtQmN3l86_4NqQbJ50Q"
GEMINI_API_KEY_5="AIzaSyCe4BkUYLa6PQKDYpK1-QDNt-W0IqmfsI0"
GEMINI_API_KEY_6="AIzaSyDe5F1R3962Nz4TL-MMQXJ98KUsRyJkUM4"
GEMINI_API_KEY_7="AIzaSyCENIaAfgazKYlx_1Eqa6qiF5Jnwcl9iVw"

# Legacy compat alias
GOOGLE_GENERATIVE_AI_API_KEY="${GEMINI_API_KEY_1}"

# Model tiers
GEMINI_MODEL_FLASH="gemini-2.0-flash"
GEMINI_MODEL_PRO="gemini-1.5-pro"
GEMINI_MODEL_LITE="gemini-2.0-flash-lite"

# Pool strategy
GEMINI_POOL_STRATEGY="round-robin"
GEMINI_MAX_RETRIES_PER_KEY="2"
GEMINI_BACKOFF_BASE_MS="500"
```

## OpenRouter AI (Free Tier Fallback)

```env
OPENROUTER_API_KEY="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"
```

## Chapa Payment Gateway

```env
CHAPA_PUBLIC_KEY="CHAPUBK-ihtmi2XUSnl6wwVrUs37kqBGoQrPYZEZ"
CHAPA_SECRET_KEY="CHASECK-08jFCTebs51ulFuSxnHGDGsMOF8jNEVx"
CHAPA_WEBHOOK_SECRET="DZQUVYKI3ItsjOmUoalWGr6g"
```

## Sentry (Error Monitoring)

```env
NEXT_PUBLIC_SENTRY_DISABLED="false"
NEXT_PUBLIC_SENTRY_DSN="https://a1b2c3d4e5f6g7h8i9j0@o0.ingest.sentry.io/0"
NEXT_PUBLIC_SENTRY_ORG="fitlife-ai-org"
NEXT_PUBLIC_SENTRY_PROJECT="fitlife-ai-project"
```

## App Configuration

```env
NEXT_PUBLIC_APP_URL="http://192.168.100.6:3000"
NODE_ENV="development"
```
