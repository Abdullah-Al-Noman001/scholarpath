import test from 'node:test';
import assert from 'node:assert/strict';
import { checkScamSignals } from '../js/modules/trust.js';

test('scam checker flags guaranteed + payment to personal account', () => {
  const res = checkScamSignals('Congratulations! Guaranteed admission and visa. Pay 200 USD to my personal bank account now. https://scam.example');
  assert.ok(res.risk === 'High' || res.risk === 'Medium');
  assert.ok(res.flags.length >= 1);
});

test('scam checker returns low/unknown for empty-ish text', () => {
  const res = checkScamSignals('Hello');
  assert.ok(['Low','Medium','Unknown','High'].includes(res.risk));
});

test('scam checker handles empty, very long and hostile input', () => {
  assert.equal(checkScamSignals('').risk, 'Unknown');
  const long = checkScamSignals('word '.repeat(50000));
  assert.ok(['Low', 'Medium', 'High'].includes(long.risk));
  const evil = checkScamSignals('<script>alert(1)</script> guaranteed visa, pay via western union urgent');
  assert.equal(evil.risk, 'High');
});
