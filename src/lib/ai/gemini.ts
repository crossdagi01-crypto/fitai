/**
 * @deprecated Use `@/lib/ai/ai-service` for new code.
 *
 * Legacy compatibility shim — re-exports generateText and generateJSON
 * from the new Gemini provider so existing generators continue working
 * without changes during the migration to ai-service.ts.
 */

export { generateText, generateJSON } from './providers/gemini-provider';
export { geminiProvider as getGeminiModel } from './providers/gemini-provider';
