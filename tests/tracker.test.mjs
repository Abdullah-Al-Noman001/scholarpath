import test from 'node:test';
import assert from 'node:assert/strict';
import { installLocalStorage, fullProfile } from './helpers.mjs';
installLocalStorage();
const { deadlineInfo, groupReminders, groupByStatus, validateApplication, validateCondition, computeNextAction, APP_STATUSES, nextDeadline } = await import('../js/modules/tracker.js');

const TODAY = new Date(2026, 11, 7); // 7 Dec 2026

test('deadlineInfo: overdue, today, soon, later, none, invalid', () => {
  assert.equal(deadlineInfo('2026-12-05', TODAY).text, 'Overdue by 2 days');
  assert.equal(deadlineInfo('2026-12-06', TODAY).text, 'Overdue by 1 day');
  assert.equal(deadlineInfo('2026-12-07', TODAY).text, 'Due today');
  assert.equal(deadlineInfo('2026-12-12', TODAY).text, 'Due in 5 days');
  assert.equal(deadlineInfo('2026-12-08', TODAY).text, 'Due in 1 day');
  assert.equal(deadlineInfo('2027-03-01', TODAY).cls, 'ok');
  assert.equal(deadlineInfo('', TODAY).days, null);
  assert.equal(deadlineInfo('2026-02-31', TODAY).text, 'Invalid date');
});

test('groupReminders: overdue / this week / later; no-deadline never overdue; finished skipped', () => {
  const apps = [
    { id: 'a', status: 'Planning', deadline: '2026-12-01' },
    { id: 'b', status: 'Preparing', deadline: '2026-12-10' },
    { id: 'c', status: 'Preparing', deadline: '2027-02-01' },
    { id: 'd', status: 'Planning', deadline: '' },
    { id: 'e', status: 'Accepted', deadline: '2026-11-01' }
  ];
  const g = groupReminders(apps, TODAY);
  assert.deepEqual(g.overdue.map(x => x.app.id), ['a']);
  assert.deepEqual(g.week.map(x => x.app.id), ['b']);
  assert.deepEqual(g.later.map(x => x.app.id), ['c']);
  assert.deepEqual(g.none.map(x => x.app.id), ['d']);
});

test('groupByStatus puts unknown statuses in Planning and covers all columns', () => {
  const cols = groupByStatus([{ id: 1, status: 'Offer' }, { id: 2, status: 'Weird' }]);
  assert.equal(Object.keys(cols).length, APP_STATUSES.length);
  assert.equal(cols.Offer.length, 1);
  assert.equal(cols.Planning.length, 1);
});

test('validateApplication requires title, a listed status and a real date', () => {
  assert.deepEqual(validateApplication({ title: 'X', status: 'Planning', deadline: '' }), {});
  const e = validateApplication({ title: '  ', status: 'free text', deadline: '2026-99-99', notes: 'n'.repeat(3000) });
  assert.ok(e.title && e.status && e.deadline && e.notes);
});

test('validateCondition', () => {
  assert.ok(validateCondition({ text: '' }).text);
  assert.deepEqual(validateCondition({ text: 'Send transcript', due: '2027-01-01' }), {});
  assert.ok(validateCondition({ text: 'x', due: 'soon' }).due);
});

test('nextDeadline prefers the nearest upcoming deadline', () => {
  const r = nextDeadline([{ id: 1, status: 'Planning', deadline: '2026-12-20' }, { id: 2, status: 'Planning', deadline: '2026-12-10' }], TODAY);
  assert.equal(r.app.id, 2);
  assert.equal(nextDeadline([], TODAY), null);
});

test('computeNextAction: overdue first, then profile gaps, then discover', () => {
  const overdue = computeNextAction(fullProfile(), [{ id: 'a', title: 'Late one', status: 'Planning', deadline: '2026-12-01' }], TODAY);
  assert.match(overdue.title, /overdue/);
  const emptyEdu = computeNextAction({ education: [], tests: [], passport: {} }, [], TODAY);
  assert.equal(emptyEdu.cta, 'Add education');
  const noTests = computeNextAction({ ...fullProfile(), tests: [] }, [], TODAY);
  assert.match(noTests.title, /English test/);
  const none = computeNextAction(fullProfile(), [], TODAY);
  assert.equal(none.cta, 'Discover opportunities');
  const missingPassportForForm = computeNextAction({ ...fullProfile(), passport: { number: '' }, personal: { ...fullProfile().personal } }, [{ id: 'x', title: 'DE', status: 'Planning', deadline: '2027-06-01', templateId: 'tpl_uniassist_de' }], TODAY);
  assert.ok(missingPassportForForm.title.length > 0);
});
