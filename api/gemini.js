/* ============================================================================
 * api/gemini.js — Vercel serverless function that proxies the Gemini API.
 *
 * The browser calls /api/gemini instead of Google directly, so the API key
 * stays on the server (read from the GEMINI_API_KEY environment variable you
 * set in the Vercel dashboard) and is never shipped to the client.
 *
 * Request body: { "model": "gemini-2.5-flash", "payload": <generateContent body> }
 * Response: the raw Gemini JSON, with the upstream status code.
 * ==========================================================================*/
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  var key = process.env.GEMINI_API_KEY;
  if (!key) {
    res.status(500).json({ error: 'Server is missing the GEMINI_API_KEY environment variable.' });
    return;
  }

  // Vercel parses JSON bodies automatically, but guard for string bodies too.
  var body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};

  var model = String(body.model || 'gemini-2.5-flash');
  // Whitelist model names to prevent the proxy being used for arbitrary URLs.
  if (!/^gemini-[A-Za-z0-9._-]+$/.test(model)) {
    res.status(400).json({ error: 'Invalid model name.' });
    return;
  }
  var payload = body.payload || {};

  try {
    var upstream = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent',
      {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }
    );
    var text = await upstream.text();
    res.status(upstream.status);
    res.setHeader('Content-Type', 'application/json');
    res.send(text);
  } catch (e) {
    res.status(502).json({ error: 'Upstream error: ' + String((e && e.message) || e) });
  }
};
