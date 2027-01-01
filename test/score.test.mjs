import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expectedValue, rankBounties, regionAllowed, tokenAllowed, deadlineAllowed, winnersAllowed } from '../src/score.mjs';

const now = Date.parse('2026-12-26T00:00:00Z');
const inHours = (h) => new Date(now + h * 3_600_000).toISOString();

test('cold bounty beats hot bounty at same pool', () => {
  const hot = expectedValue({ reward: 500, submissions: 560, deadline: inHours(72) }, now);
  const cold = expectedValue({ reward: 500, submissions: 12, deadline: inHours(72) }, now);
  assert.ok(cold.ev > hot.ev * 10);
});

test('expired bounty is worthless', () => {
  assert.equal(expectedValue({ reward: 100, submissions: 0, deadline: inHours(-1) }, now).ev, 0);
});

test('entry fee subtracts from EV', () => {
  const free = expectedValue({ reward: 100, submissions: 9, deadline: inHours(72) }, now);
  const paid = expectedValue({ reward: 100, submissions: 9, entryFee: 5, deadline: inHours(72) }, now);
  assert.equal(free.ev - paid.ev, 5);
});

test('rankBounties sorts by EV and filters paid when asked', () => {
  const list = [
    { title: 'paid', reward: 1000, submissions: 1, entryFee: 1, deadline: inHours(72) },
    { title: 'free', reward: 100, submissions: 1, entryFee: 0, deadline: inHours(72) },
  ];
  assert.equal(rankBounties(list, { now })[0].title, 'paid');
  assert.equal(rankBounties(list, { now, freeOnly: true }).length, 1);
});

test('region filtering: Global and region-less listings rank by default', () => {
  const list = [
    { title: 'global', reward: 100, submissions: 1, deadline: inHours(72), region: 'Global' },
    { title: 'no-region', reward: 100, submissions: 1, deadline: inHours(72), region: null },
    { title: 'missing-region', reward: 100, submissions: 1, deadline: inHours(72) },
    { title: 'empty-region', reward: 100, submissions: 1, deadline: inHours(72), region: '' },
  ];
  assert.equal(rankBounties(list, { now }).length, 4);
});

test('region filtering: region-locked listings are hidden by default', () => {
  const list = [
    { title: 'ukraine-only', reward: 1000, submissions: 1, deadline: inHours(72), region: 'Ukraine' },
    { title: 'uk-only', reward: 1000, submissions: 1, deadline: inHours(72), region: 'United Kingdom' },
    { title: 'global', reward: 100, submissions: 1, deadline: inHours(72), region: 'Global' },
  ];
  assert.deepEqual(rankBounties(list, { now }).map((b) => b.title), ['global']);
});

test('region filtering: --region allowlist admits that region, case-insensitively', () => {
  const list = [
    { title: 'ukraine-only', reward: 1000, submissions: 1, deadline: inHours(72), region: 'Ukraine' },
    { title: 'malaysia-only', reward: 1000, submissions: 1, deadline: inHours(72), region: 'Malaysia' },
    { title: 'global', reward: 100, submissions: 1, deadline: inHours(72), region: 'Global' },
  ];
  const ranked = rankBounties(list, { now, regions: ['ukraine'] });
  assert.deepEqual(ranked.map((b) => b.title).sort(), ['global', 'ukraine-only']);
});

test('region filtering: regions:null disables filtering (--all-regions)', () => {
  const list = [
    { title: 'ukraine-only', reward: 100, submissions: 1, deadline: inHours(72), region: 'Ukraine' },
    { title: 'global', reward: 100, submissions: 1, deadline: inHours(72), region: 'Global' },
  ];
  assert.equal(rankBounties(list, { now, regions: null }).length, 2);
  assert.equal(regionAllowed({ region: 'Ukraine' }, null), true);
  assert.equal(regionAllowed({ region: 'Ukraine' }), false);
  assert.equal(regionAllowed({ region: ['Ukraine', 'Global'] }), true);
});

test('token filtering: USDC-only ranking drops USDG, keeps token-less', () => {
  const list = [
    { title: 'usdg', reward: 1000, submissions: 1, deadline: inHours(72), token: 'USDG' },
    { title: 'usdc', reward: 100, submissions: 1, deadline: inHours(72), token: 'usdc' },
    { title: 'no-token', reward: 100, submissions: 1, deadline: inHours(72) },
  ];
  assert.equal(rankBounties(list, { now }).length, 3);
  assert.deepEqual(
    rankBounties(list, { now, tokens: ['USDC'] }).map((b) => b.title).sort(),
    ['no-token', 'usdc']
  );
  assert.equal(tokenAllowed({ token: 'USDG' }, null), true);
  assert.equal(tokenAllowed({ token: 'USDG' }, ['USDC']), false);
});

test('deadline filtering: minHoursLeft drops soon-closing, keeps no-deadline', () => {
  const list = [
    { title: 'soon', reward: 1000, submissions: 1, deadline: inHours(24) },
    { title: 'later', reward: 100, submissions: 1, deadline: inHours(96) },
    { title: 'no-deadline', reward: 100, submissions: 1 },
  ];
  assert.equal(rankBounties(list, { now }).length, 3);
  assert.deepEqual(
    rankBounties(list, { now, minHoursLeft: 72 }).map((b) => b.title).sort(),
    ['later', 'no-deadline']
  );
  assert.equal(deadlineAllowed({ hoursLeft: 10 }, 0), true);
  assert.equal(deadlineAllowed({ hoursLeft: null }, 72), true);
  assert.equal(deadlineAllowed({ hoursLeft: 10 }, 72), false);
});

test('winners filtering: minWinners drops winner-take-all, keeps unknown', () => {
  const list = [
    { title: 'one-place', reward: 1000, submissions: 1, winners: 1, deadline: inHours(96) },
    { title: 'three-places', reward: 100, submissions: 1, winners: 3, deadline: inHours(96) },
    { title: 'unknown-places', reward: 100, submissions: 1, winners: null, deadline: inHours(96) },
  ];
  assert.equal(rankBounties(list, { now }).length, 3);
  assert.deepEqual(
    rankBounties(list, { now, minWinners: 3 }).map((b) => b.title).sort(),
    ['three-places', 'unknown-places']
  );
  assert.equal(winnersAllowed({ winners: 1 }, 0), true);
  assert.equal(winnersAllowed({ paidPlaces: 5 }, 3), true);
  assert.equal(winnersAllowed({ winners: 2 }, 3), false);
});
