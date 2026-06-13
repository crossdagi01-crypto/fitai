import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs';

// ─────────────────────────────────────────────────────────
// Security Headers
// Applied to all routes for defense-in-depth.
// ─────────────────────────────────────────────────────────

const securityHeaders = [
  // Prevent MIME type sniffing
  { key: 'X-Content-Type-Options', value: 'nosniff' },

  // Prevent clickjacking
  { key: 'X-Frame-Options', value: 'DENY' },

  // Enable XSS filter in older browsers
  { key: 'X-XSS-Protection', value: '1; mode=block' },

  // Control referrer information
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },

  // DNS prefetch control
  { key: 'X-DNS-Prefetch-Control', value: 'on' },

  // Restrict browser features
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(self), payment=(), usb=(), bluetooth=()'
  },

  // HTTP Strict Transport Security (2 years, include subdomains, preload)
  ...(process.env.NODE_ENV === 'production'
    ? [
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload'
        }
      ]
    : []),

  // Content Security Policy — restrictive but allows necessary resources
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      // Allow inline scripts for Next.js hydration.
      // 'unsafe-eval' is required by React in development (error overlay, source maps).
      // It is intentionally excluded from production builds.
      process.env.NODE_ENV === 'development'
        ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.youtube.com https://www.googletagmanager.com https://unpkg.com"
        : "script-src 'self' 'unsafe-inline' https://www.youtube.com https://www.googletagmanager.com https://unpkg.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com",
      "font-src 'self' https://fonts.gstatic.com",
      // HTTPS only — no http: sources
      "img-src 'self' data: blob: https:",
      // Allow YouTube embeds and AI provider connections
      "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
      // Narrowed: specific known providers only — no broad wss:/ws:
      process.env.NODE_ENV === 'development'
        ? "connect-src 'self' ws://localhost:* ws://127.0.0.1:* wss://localhost:* wss://127.0.0.1:* https://api.openrouter.ai https://generativelanguage.googleapis.com https://*.ingest.sentry.io https://app.inngest.com wss://app.inngest.com wss://*.upstash.io"
        : "connect-src 'self' https://api.openrouter.ai https://generativelanguage.googleapis.com https://*.ingest.sentry.io https://app.inngest.com wss://app.inngest.com wss://*.upstash.io",
      "media-src 'self' https://www.youtube.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self' https://accounts.google.com",
      "frame-ancestors 'none'",
      ...(process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_APP_URL?.startsWith('https')
        ? ['upgrade-insecure-requests']
        : [])
    ].filter(Boolean).join('; ')
  }
];

// ─────────────────────────────────────────────────────────
// Base Next.js Configuration
// ─────────────────────────────────────────────────────────

const baseConfig: NextConfig = {
  output: process.env.BUILD_STANDALONE === 'true' ? 'standalone' : undefined,

  // ── Compress all responses (gzip/br) ──────────────────
  compress: true,

  // ── Image Optimization ─────────────────────────────────
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 3600,
    remotePatterns: [
      { protocol: 'https', hostname: 'api.slingacademy.com', port: '' },
      { protocol: 'https', hostname: 'avatars.githubusercontent.com', port: '' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com', port: '' },
      // Cloudflare R2 (for user-uploaded images)
      { protocol: 'https', hostname: '*.r2.cloudflarestorage.com', port: '' },
      // Supabase Storage
      { protocol: 'https', hostname: '*.supabase.co', port: '' }
    ]
  },

  // ── Security + Performance Headers ────────────────────
  async headers() {
    return [
      {
        // Apply to all routes
        source: '/(.*)',
        headers: securityHeaders
      },
      // Note: Do NOT add custom Cache-Control for /_next/static —
      // Next.js manages immutable asset caching automatically.
      {
        // API routes: no cache by default, CORS restricted
        source: '/api/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
          {
            key: 'Access-Control-Allow-Origin',
            value: process.env.NEXT_PUBLIC_APP_URL ?? 'https://fitness.gnexuset.com'
          },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' }
        ]
      }
    ];
  },

  // ── Redirects ──────────────────────────────────────────
  async redirects() {
    return [
      // Redirect old /dashboard to the new layout
      {
        source: '/home',
        destination: '/dashboard',
        permanent: true
      }
    ];
  },

  // ── TypeScript in Build ────────────────────────────────
  typescript: {
    // Fail production builds on TS errors
    ignoreBuildErrors: false
  },

  // ── Experimental Features ──────────────────────────────
  experimental: {
    // Optimize package imports — reduces bundle size for icon libraries
    optimizePackageImports: [
      '@tabler/icons-react',
      'lucide-react',
      'recharts',
      '@radix-ui/react-icons',
      'framer-motion'
    ]
  },

  // ── Server External Packages ───────────────────────────
  // Keep these packages as native Node.js require() calls instead of
  // bundling them through webpack. This eliminates the "Critical dependency:
  // the request of a dependency is an expression" warnings from
  // @prisma/instrumentation → @opentelemetry → Sentry.
  serverExternalPackages: ['@opentelemetry/instrumentation', '@prisma/instrumentation'],

  // ── Remove console.log in production ──────────────────
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false
  },

  // ── Webpack customizations ─────────────────────────────
  webpack: (config, { isServer }) => {
    // Ignore server-only modules in client bundle
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        crypto: false
      };
    }

    // Suppress "Critical dependency: the request of a dependency is an expression"
    // warnings emitted by @opentelemetry/instrumentation and similar packages
    // that use dynamic require() internally. These are benign third-party patterns
    // that cannot be fixed upstream; silencing them keeps build output clean.
    config.ignoreWarnings = [
      ...(config.ignoreWarnings ?? []),
      { module: /@opentelemetry\/instrumentation/ },
      { module: /@prisma\/instrumentation/ }
    ];

    return config;
  },

  // ── Packages that need server-side transpilation ───────
  transpilePackages: [],

  // ── Powered-By header removal ──────────────────────────
  poweredByHeader: false
};

// ─────────────────────────────────────────────────────────
// Sentry Config (conditional on environment)
// ─────────────────────────────────────────────────────────

let configWithPlugins: NextConfig = baseConfig;

if (process.env.NEXT_PUBLIC_SENTRY_DISABLED !== 'true') {
  configWithPlugins = withSentryConfig(configWithPlugins, {
    org: process.env.NEXT_PUBLIC_SENTRY_ORG,
    project: process.env.NEXT_PUBLIC_SENTRY_PROJECT,
    silent: !process.env.CI,
    widenClientFileUpload: true,
    tunnelRoute: '/monitoring',
    telemetry: false,

    webpack: {
      reactComponentAnnotation: { enabled: true },
      treeshake: { removeDebugLogging: true }
    },

    sourcemaps: {
      disable: !process.env.NEXT_PUBLIC_SENTRY_ORG || !process.env.NEXT_PUBLIC_SENTRY_PROJECT
    }
  });
}

export default configWithPlugins;
