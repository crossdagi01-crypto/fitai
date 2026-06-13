/**
 * Live Exchange Rate Utility (Gap #24)
 * Fetches USD→ETB and other currency rates from ExchangeRate-API,
 * caches them in-process for 24 hours to stay within free tier limits.
 *
 * Env vars required:
 *   EXCHANGE_RATE_API_KEY — free key from https://www.exchangerate-api.com
 *
 * If the key is absent or the API is unreachable, falls back to the
 * compile-time fallback constant (currently 115.0) so payments never break.
 */

import { logger } from '@/lib/logger';

const FALLBACK_USD_ETB = 115.0; // Updated baseline (use live rate in production)
const CACHE_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

interface RateCache {
  rates: Record<string, number>;
  fetchedAt: number;
  baseCurrency: string;
}

/** In-process rate cache — survives the lifetime of the serverless warm instance */
let rateCache: RateCache | null = null;

/**
 * Returns cached exchange rates, refreshing the cache if it is stale (>24h)
 * or missing. Rates are relative to USD (e.g., rates['ETB'] = 117.5).
 */
export async function getExchangeRates(): Promise<Record<string, number>> {
  const now = Date.now();

  if (rateCache && now - rateCache.fetchedAt < CACHE_DURATION_MS) {
    return rateCache.rates;
  }

  const apiKey = process.env.EXCHANGE_RATE_API_KEY;
  if (!apiKey) {
    logger.warn('[FX_RATES] EXCHANGE_RATE_API_KEY not set — using compile-time fallback rate');
    return { ETB: FALLBACK_USD_ETB, EUR: 0.92, GBP: 0.79 };
  }

  try {
    const res = await fetch(
      `https://v6.exchangerate-api.com/v6/${apiKey}/latest/USD`,
      { next: { revalidate: 86400 } } // Works with Next.js fetch caching
    );

    if (!res.ok) {
      throw new Error(`ExchangeRate-API responded with ${res.status}`);
    }

    const data = await res.json();

    if (data.result !== 'success') {
      throw new Error(`ExchangeRate-API error: ${data['error-type']}`);
    }

    rateCache = {
      rates: data.conversion_rates as Record<string, number>,
      fetchedAt: now,
      baseCurrency: 'USD'
    };

    logger.info('[FX_RATES] Exchange rates refreshed', {
      etb: data.conversion_rates?.ETB,
      source: 'ExchangeRate-API'
    });

    return rateCache.rates;
  } catch (err) {
    logger.error('[FX_RATES] Failed to fetch live rates, falling back to defaults', err);
    return { ETB: FALLBACK_USD_ETB, EUR: 0.92, GBP: 0.79 };
  }
}

/**
 * Returns the current USD → ETB exchange rate.
 * Used as a drop-in replacement for the hardcoded `USD_TO_ETB_FX_RATE` constant.
 */
export async function getUsdToEtbRate(): Promise<number> {
  const rates = await getExchangeRates();
  return rates['ETB'] ?? FALLBACK_USD_ETB;
}

/**
 * Converts an amount from one currency to another using live rates.
 * @param amount - The amount to convert
 * @param from   - Source currency code (e.g., 'USD')
 * @param to     - Target currency code (e.g., 'ETB')
 * @returns Converted amount, rounded to 2 decimal places
 */
export async function convertCurrency(amount: number, from: string, to: string): Promise<number> {
  if (from === to) return amount;

  const rates = await getExchangeRates();

  // Convert from → USD first, then USD → to
  const fromRate = from === 'USD' ? 1 : rates[from];
  const toRate = to === 'USD' ? 1 : rates[to];

  if (!fromRate || !toRate) {
    logger.warn('[FX_RATES] Unknown currency pair, returning original amount', { from, to });
    return amount;
  }

  const amountInUsd = amount / fromRate;
  return Math.round(amountInUsd * toRate * 100) / 100;
}

/**
 * GET /api/fx/rates — Public endpoint to expose current rates to the frontend
 */
export async function buildRatesPayload() {
  const rates = await getExchangeRates();
  return {
    base: 'USD',
    rates: {
      ETB: rates['ETB'] ?? FALLBACK_USD_ETB,
      EUR: rates['EUR'] ?? 0.92,
      GBP: rates['GBP'] ?? 0.79,
      KES: rates['KES'] ?? 130,
      NGN: rates['NGN'] ?? 1600,
      ZAR: rates['ZAR'] ?? 18.5
    },
    cachedAt: rateCache?.fetchedAt ? new Date(rateCache.fetchedAt).toISOString() : null,
    source: process.env.EXCHANGE_RATE_API_KEY ? 'live' : 'fallback'
  };
}
