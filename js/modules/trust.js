/**
 * trust.js - trust helpers, scam checker rules, report helpers.
 */
import { storage } from '../storage.js';
import { getCurrentUser } from '../auth.js';

export function trustBadgeMeta(level) {
  const l = String(level || '').trim();
  if (l === 'High') return { cls: 'badge-success', text: 'High' };
  if (l === 'Medium') return { cls: 'badge-warn', text: 'Medium' };
  if (l === 'Low') return { cls: 'badge-muted', text: 'Low' };
  return { cls: 'badge-muted', text: l || 'Unverified' };
}

export function checkScamSignals(text) {
  const t = String(text || '').trim();
  const flags = [];
  const lower = t.toLowerCase();

  if (!t) return { risk: 'Unknown', score: 0, flags: [{ type: 'info', text: 'Paste some text to analyze.' }] };

  // Patterns
  const patterns = [
    { re: /(guaranteed (admission|visa)|100% (success|acceptance)|guarantee (you will|to get))/i, msg: 'Promises guaranteed admission or visa (no one can guarantee this).', weight: 3 },
    { re: /(pay (to|via) (personal|someone.?s) (bank|account)|send money to (bikash|nagad|rocket|personal)|western union|moneygram)/i, msg: 'Asks for payment to a personal account/mobile wallet (common scam pattern).', weight: 3 },
    { re: /(processing fee|registration fee|application fee)\s*(pay|send|transfer)/i, msg: 'Mentions paying a fee in a casual/payment-direct way. Many official fees are paid via official portals only.', weight: 2 },
    { re: /(urgent|hurry|last chance|act now|within 24 hours|today only)/i, msg: 'Uses urgency pressure to rush you.', weight: 2 },
    { re: /(whatsapp|telegram)\s*(only|number|contact)/i, msg: 'Directs you to WhatsApp/Telegram instead of official channels.', weight: 2 },
    { re: /(gmail\.com|yahoo\.com|hotmail\.com|outlook\.com)\b/i, msg: 'Uses a free email address for an official-sounding offer (check carefully).', weight: 2 },
    { re: /(no ielts|no english test|no documents needed)/i, msg: 'Claims no English test/documents needed (often unrealistic).', weight: 2 },
    { re: /(lottery|won|selected) (scholarship|you)/i, msg: 'Claims you won or were selected unexpectedly (common scam).', weight: 3 },
    { re: /(agent will do everything|we will guarantee)/i, msg: 'Makes big promises about guaranteed outcomes.', weight: 2 }
  ];

  for (const p of patterns) {
    if (p.re.test(t)) flags.push({ type: 'flag', text: p.msg, weight: p.weight });
  }

  // No links / no official source
  if (!/(https?:\/\/|www\.)/i.test(t)) {
    flags.push({ type: 'warn', text: 'No official website link mentioned in the message.', weight: 1 });
  }

  // Length very short
  if (t.length < 40) {
    flags.push({ type: 'info', text: 'Message is very short; hard to verify. Ask for official links and written details.', weight: 0 });
  }

  const score = flags.reduce((s, f) => s + (f.weight || 0), 0);
  let risk = 'Low';
  if (score >= 6) risk = 'High';
  else if (score >= 3) risk = 'Medium';

  if (flags.length === 0) {
    flags.push({ type: 'ok', text: 'No obvious red flags detected by basic rules. Still verify on the official website.', weight: 0 });
  }

  return { risk, score, flags };
}

export function submitReport({ listingId, reason, details }) {
  const user = getCurrentUser();
  const report = {
    id: storage.uid('rpt'),
    listingId: listingId || '',
    userId: user ? user.id : 'guest',
    reason: reason || 'Other',
    details: String(details || '').trim(),
    status: 'open',
    createdAt: storage.nowISO()
  };
  storage.insert('reports', report);
  return report;
}
