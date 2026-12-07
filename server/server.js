/**
 * ScholarPath Layer B - optional LLM proxy.
 * Keeps API key on server. Front-end falls back to Layer A when unavailable.
 */
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

const app = express();
const PORT = Number(process.env.PORT || 8787);
const APP_ORIGIN = process.env.APP_ORIGIN || 'http://localhost:3000';
const MAX_BODY_BYTES = Number(process.env.MAX_BODY_BYTES || 12000);

app.use(cors({ origin: APP_ORIGIN, methods: ['POST', 'GET', 'OPTIONS'] }));
app.use(express.json({ limit: MAX_BODY_BYTES }));

const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60000),
  max: Number(process.env.RATE_LIMIT_MAX || 20),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' }
});
app.use('/api/', limiter);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'scholarpath-proxy', aiConfigured: !!process.env.OPENAI_API_KEY });
});

const SYSTEM_PROMPT = `You are ScholarPath Assistant, a helpful guide for study-abroad and scholarship applicants.
Rules:
- Be accurate, calm, and use simple English.
- Use ONLY the provided context for facts about ScholarPath listings, templates, and user-specific data.
- If you are not sure, say "I am not sure" and tell the user to confirm on the official website.
- NEVER invent deadlines, fees, scholarship amounts, requirements, or visa outcomes.
- NEVER ask for passwords or payments. NEVER help forge documents.
- When giving guidance, be practical and step-by-step.
- If the user asks to do something risky (fake documents, lying, scam), refuse clearly and offer a safe alternative.`;

app.post('/api/chat', async (req, res) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return res.status(503).json({ error: 'AI mode is not configured on the server. Using local assistant instead.' });

    const { messages, context } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages array is required.' });
    }
    // Keep payload small and safe.
    const safeMessages = messages.slice(-12).map(m => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content || '').slice(0, 2000)
    }));
    const contextText = String(context || '').slice(0, 6000);

    const body = {
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.3,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'system', content: `Context (trusted app data):\n${contextText || 'No extra context.'}` },
        ...safeMessages
      ]
    };

    const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
    const response = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      return res.status(502).json({ error: 'AI provider error.', detail: text.slice(0, 300) });
    }
    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content?.trim() || 'Sorry, I could not generate a response.';
    return res.json({ answer, model: data?.model || body.model });
  } catch (err) {
    console.error('chat error', err);
    return res.status(500).json({ error: 'Server error.' });
  }
});

app.listen(PORT, () => {
  console.log(`ScholarPath proxy listening on http://localhost:${PORT}`);
  console.log(`AI configured: ${!!process.env.OPENAI_API_KEY}`);
});
