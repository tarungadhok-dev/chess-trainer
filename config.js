/* ============================================================================
 * config.js — Public, committable configuration (NO SECRETS).
 *
 * The API key is NOT stored here. On the deployed site it lives only in the
 * Vercel `GEMINI_API_KEY` environment variable, used by the /api/gemini proxy.
 * For local development, the key is loaded from `config.local.js` (git-ignored),
 * which is loaded right after this file in index.html.
 * ==========================================================================*/

// Default model. Verified working: "gemini-2.5-flash" and "gemini-3.5-flash".
window.GEMINI_MODEL = "gemini-2.5-flash";
