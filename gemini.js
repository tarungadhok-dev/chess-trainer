/* ============================================================================
 * gemini.js — Thin browser client for the Google Gemini API.
 * Exposes window.GeminiCoach with structured-output + free-text helpers.
 *
 * Uses the classic, widely-supported structured-output config
 * (generationConfig.responseMimeType + responseSchema), which was verified to
 * work against the live v1beta endpoint. All calls fail gracefully so the app
 * keeps working offline (the local engine provides hints and a basic report).
 * ==========================================================================*/
(function (global) {
  'use strict';

  var ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/';
  var KEY_LS = 'chessTrainer_geminiKey';
  var MODEL_LS = 'chessTrainer_geminiModel';

  function ls(get, k, v) {
    try { return get ? localStorage.getItem(k) : localStorage.setItem(k, v); }
    catch (e) { return null; }
  }
  function getKey() { return ls(true, KEY_LS) || global.GEMINI_API_KEY || ''; }
  function getModel() { return ls(true, MODEL_LS) || global.GEMINI_MODEL || 'gemini-2.5-flash'; }
  function setKey(k) { ls(false, KEY_LS, k || ''); }
  function isHttp() { return /^https?:$/.test(location.protocol); }
  // The coach is available if we have a client key (local dev) OR we're served
  // over http(s), where the serverless proxy may hold the key server-side.
  function isAvailable() { return !!getKey() || isHttp(); }

  function extractText(json) {
    var cand = json && json.candidates && json.candidates[0];
    var parts = cand && cand.content && cand.content.parts;
    var text = '';
    if (parts) parts.forEach(function (p) { if (typeof p.text === 'string') text += p.text; });
    return text;
  }

  var SYSTEM = 'You are a warm, encouraging, and knowledgeable chess coach for a ' +
    'learning app. Keep language clear and motivating. Tailor depth to the ' +
    'player\'s level. Never invent illegal moves; if unsure about a concrete ' +
    'line, speak in general principles instead.';

  // Core request. Returns the concatenated text of the first candidate.
  // Prefers the serverless proxy (/api/gemini) so the key stays server-side;
  // falls back to a direct call when a client key is configured (local dev).
  async function raw(body) {
    var model = getModel();

    // 1) Try the serverless proxy when served over http(s).
    if (isHttp()) {
      try {
        var pr = await fetch('/api/gemini', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: model, payload: body })
        });
        if (pr.ok) return extractText(await pr.json());
        // 404 => no proxy here (e.g. local static server); fall through to direct.
        if (pr.status !== 404) {
          var pe = await pr.text();
          if (!getKey()) throw new Error('Coach service error ' + pr.status + ': ' + pe.slice(0, 160));
        }
      } catch (e) {
        if (!getKey()) throw e; // no fallback possible
      }
    }

    // 2) Direct call with a client-side key (local development only).
    var key = getKey();
    if (!key) throw new Error('AI coach is not configured on this server.');
    var res = await fetch(ENDPOINT + model + ':generateContent', {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      var errText = await res.text();
      throw new Error('Gemini API error ' + res.status + ': ' + errText.slice(0, 200));
    }
    return extractText(await res.json());
  }

  // Structured output → parsed object matching `schema`.
  async function generateJSON(prompt, schema, system) {
    var text = await raw({
      systemInstruction: { parts: [{ text: system || SYSTEM }] },
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: schema,
        temperature: 0.6
      }
    });
    try { return JSON.parse(text); }
    catch (e) {
      var m = text.match(/\{[\s\S]*\}/);
      if (m) { try { return JSON.parse(m[0]); } catch (e2) { } }
      throw new Error('Could not parse structured response.');
    }
  }

  // Free-text generation (for the chat coach). `history` is an array of
  // { role:'user'|'model', text:'' }.
  async function generateText(history, system, temperature) {
    var contents = history.map(function (m) {
      return { role: m.role === 'model' ? 'model' : 'user', parts: [{ text: m.text }] };
    });
    return await raw({
      systemInstruction: { parts: [{ text: system || SYSTEM }] },
      contents: contents,
      generationConfig: { temperature: typeof temperature === 'number' ? temperature : 0.7 }
    });
  }

  global.GeminiCoach = {
    isAvailable: isAvailable,
    getKey: getKey,
    setKey: setKey,
    getModel: getModel,
    generateJSON: generateJSON,
    generateText: generateText,
    SYSTEM: SYSTEM
  };
})(window);
